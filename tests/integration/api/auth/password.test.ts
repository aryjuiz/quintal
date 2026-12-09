import database from "infra/database";
import {
  startPwnedServer,
  type PwnedServer,
} from "tests/fixtures/pwned-passwords-server";
import orchestrator from "tests/orchestrator";
import {
  call,
  createPassword,
  GOOD,
  nextIp,
  OTHER,
  sessionIsValid,
  signInWithPassword,
  storedPassword,
} from "./password-helpers";

let pwned: PwnedServer;

beforeAll(async () => {
  pwned = await startPwnedServer();
});

afterAll(async () => {
  await pwned.close();
});

beforeEach(async () => {
  pwned.up();
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

const countUsers = async () =>
  (await database.query("SELECT count(*)::int AS total FROM users")).rows[0]
    .total;

async function anaWithSession() {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  return orchestrator.signInAs("ana@quintal.local");
}

describe("creating a password in /conta", () => {
  test("without a session it is 401 and nothing is stored", async () => {
    const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
    const { response } = await call("/api/v1/me/password", {
      body: { newPassword: GOOD },
    });
    expect(response.status).toBe(401);
    expect(await storedPassword(ana.id)).toBeNull();
  });

  test("a request from another site is refused", async () => {
    const { cookie, userId } = await anaWithSession();
    const response = await fetch("http://localhost:3000/api/v1/me/password", {
      method: "POST",
      headers: {
        origin: "https://outro-site.example",
        "content-type": "text/plain",
        cookie,
      },
      body: JSON.stringify({ newPassword: GOOD }),
    });
    expect(response.status).toBe(403);
    expect(await storedPassword(userId)).toBeNull();
  });

  test("a fresh session creates it, stored only as a hash", async () => {
    const { cookie, userId } = await anaWithSession();
    const { response } = await createPassword(cookie, GOOD);
    expect(response.status).toBe(200);
    const hash = await storedPassword(userId);
    expect(hash).toEqual(expect.any(String));
    expect(hash).not.toContain(GOOD);
    expect(hash).not.toContain("caderno");
  });

  test("an old session gets 403 and must sign in again", async () => {
    const { cookie, userId } = await anaWithSession();
    await database.query(
      "UPDATE sessions SET created_at = now() - interval '2 days' WHERE user_id = $1",
      [userId],
    );
    const { response } = await createPassword(cookie, GOOD);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "SESSION_NOT_FRESH" });
    expect(await storedPassword(userId)).toBeNull();
  });

  test("fewer than 10 characters is refused; exactly 10 is fine", async () => {
    const { cookie, userId } = await anaWithSession();
    const short = await createPassword(cookie, "123456789");
    expect(short.response.status).toBe(400);
    expect(await short.response.json()).toMatchObject({
      code: "PASSWORD_TOO_SHORT",
    });
    expect(await storedPassword(userId)).toBeNull();
    expect((await createPassword(cookie, "abcdefghij")).response.status).toBe(
      200,
    );
  });

  test("more than 128 characters is refused", async () => {
    const { cookie, userId } = await anaWithSession();
    const { response } = await createPassword(cookie, "a".repeat(129));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "PASSWORD_TOO_LONG" });
    expect(await storedPassword(userId)).toBeNull();
  });

  test("a body without a string password is refused", async () => {
    const { cookie, userId } = await anaWithSession();
    const { response } = await call("/api/v1/me/password", {
      cookies: [cookie],
      body: { newPassword: 1234567890 },
    });
    expect(response.status).toBe(400);
    expect(await storedPassword(userId)).toBeNull();
  });

  test("a leaked password is refused, and only a hash prefix leaves", async () => {
    pwned.leak("senha-vazada-2024");
    const { cookie, userId } = await anaWithSession();
    pwned.requests.length = 0;
    const { response } = await createPassword(cookie, "senha-vazada-2024");
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "PASSWORD_COMPROMISED",
    });
    expect(await storedPassword(userId)).toBeNull();
    expect(pwned.requests).toEqual([
      expect.stringMatching(/^\/range\/[0-9A-F]{5}$/),
    ]);
  });

  test("with the leak service down, the password is accepted", async () => {
    pwned.down();
    const { cookie, userId } = await anaWithSession();
    const { response } = await createPassword(cookie, GOOD);
    expect(response.status).toBe(200);
    expect(await storedPassword(userId)).toEqual(expect.any(String));
  });

  test("a second password is refused: changing asks for the current one", async () => {
    const { cookie, userId } = await anaWithSession();
    await createPassword(cookie, GOOD);
    const before = await storedPassword(userId);
    const { response } = await createPassword(cookie, OTHER);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "PASSWORD_ALREADY_SET",
    });
    expect(await storedPassword(userId)).toBe(before);
  });
});

describe("signing in with a password", () => {
  test("the right password opens a session", async () => {
    const { cookie } = await anaWithSession();
    await createPassword(cookie, GOOD);
    const { response, sessionCookie } = await signInWithPassword(
      "  Ana@Quintal.Local ",
      GOOD,
    );
    expect(response.status).toBe(200);
    expect(sessionCookie).toBeDefined();
    expect(await sessionIsValid(sessionCookie!)).toBe(true);
  });

  test("wrong password, unknown e-mail and no password answer the same", async () => {
    const { cookie } = await anaWithSession();
    await createPassword(cookie, GOOD);
    await orchestrator.createUser({ email: "bia@quintal.local" });

    const answers = [];
    for (const [email, password] of [
      ["ana@quintal.local", OTHER],
      ["ninguem@quintal.local", GOOD],
      ["bia@quintal.local", GOOD],
    ]) {
      const { response, sessionCookie } = await signInWithPassword(
        email,
        password,
      );
      expect(sessionCookie).toBeUndefined();
      answers.push({ status: response.status, body: await response.json() });
    }
    expect(answers[0].status).toBe(401);
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[2]).toEqual(answers[0]);
  });

  test("signing up with e-mail and password stays closed", async () => {
    const before = await countUsers();
    const { response, sessionCookie } = await call("/api/auth/sign-up/email", {
      body: { email: "nova@quintal.local", password: GOOD, name: "Nova" },
    });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(sessionCookie).toBeUndefined();
    expect(await countUsers()).toBe(before);
  });

  test("the sixth try in a minute from one IP is refused", async () => {
    const { cookie } = await anaWithSession();
    await createPassword(cookie, GOOD);
    const ip = nextIp();
    for (let i = 0; i < 5; i += 1) {
      const { response } = await signInWithPassword(
        "ana@quintal.local",
        OTHER,
        ip,
      );
      expect(response.status).toBe(401);
    }
    const { response } = await signInWithPassword(
      "ana@quintal.local",
      GOOD,
      ip,
    );
    expect(response.status).toBe(429);
  });

  test("the eleventh try on one account is refused, even from new IPs", async () => {
    const { cookie } = await anaWithSession();
    await createPassword(cookie, GOOD);
    for (let i = 0; i < 10; i += 1) {
      const { response } = await signInWithPassword("ana@quintal.local", OTHER);
      expect(response.status).toBe(401);
    }
    const blocked = await signInWithPassword(" ANA@quintal.local", GOOD);
    expect(blocked.response.status).toBe(429);
    expect(blocked.sessionCookie).toBeUndefined();

    // Outra conta segue entrando, e o link mágico continua valendo para Ana.
    await orchestrator.createUser({ email: "bia@quintal.local" });
    const bia = await orchestrator.signInAs("bia@quintal.local");
    await createPassword(bia.cookie, OTHER);
    const ok = await signInWithPassword("bia@quintal.local", OTHER);
    expect(ok.response.status).toBe(200);
    const link = await orchestrator.signInAs("ana@quintal.local");
    expect(await sessionIsValid(link.cookie)).toBe(true);
  });

  test("the account limit keeps no e-mail in the database", async () => {
    await signInWithPassword("ana-rastro@quintal.local", OTHER);
    const keys = await database.query<{ key: string }>(
      "SELECT key FROM auth_rate_limits WHERE key LIKE 'password-sign-in:%'",
    );
    expect(keys.rowCount).toBe(1);
    expect(keys.rows[0].key).not.toContain("ana-rastro");
    expect(keys.rows[0].key).not.toContain("quintal.local");
  });
});

describe("changing the password", () => {
  test("without a session it is 401", async () => {
    const { response } = await call("/api/auth/change-password", {
      body: { currentPassword: GOOD, newPassword: OTHER },
    });
    expect(response.status).toBe(401);
  });

  test("the wrong current password changes nothing", async () => {
    const { cookie, userId } = await anaWithSession();
    expect((await createPassword(cookie, GOOD)).response.status).toBe(200);
    const before = await storedPassword(userId);
    expect(before).toEqual(expect.any(String));
    const { response } = await call("/api/auth/change-password", {
      cookies: [cookie],
      body: { currentPassword: "nao-e-essa-senha", newPassword: OTHER },
    });
    expect(response.status).toBe(400);
    expect(await storedPassword(userId)).toBe(before);
  });

  test("a leaked new password is refused", async () => {
    pwned.leak("outra-senha-vazada");
    const { cookie, userId } = await anaWithSession();
    await createPassword(cookie, GOOD);
    const before = await storedPassword(userId);
    const { response } = await call("/api/auth/change-password", {
      cookies: [cookie],
      body: { currentPassword: GOOD, newPassword: "outra-senha-vazada" },
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "PASSWORD_COMPROMISED",
    });
    expect(await storedPassword(userId)).toBe(before);
  });

  test("it ends every other session, even if the client asks to keep them", async () => {
    const { cookie } = await anaWithSession();
    await createPassword(cookie, GOOD);
    const other = await signInWithPassword("ana@quintal.local", GOOD);
    expect(await sessionIsValid(other.sessionCookie!)).toBe(true);

    const changed = await call("/api/auth/change-password", {
      cookies: [cookie],
      body: {
        currentPassword: GOOD,
        newPassword: OTHER,
        revokeOtherSessions: false,
      },
    });
    expect(changed.response.status).toBe(200);
    expect(changed.sessionCookie).toBeDefined();
    expect(await sessionIsValid(changed.sessionCookie!)).toBe(true);
    expect(await sessionIsValid(other.sessionCookie!)).toBe(false);
    expect(await sessionIsValid(cookie)).toBe(false);

    expect(
      (await signInWithPassword("ana@quintal.local", GOOD)).response.status,
    ).toBe(401);
    expect(
      (await signInWithPassword("ana@quintal.local", OTHER)).response.status,
    ).toBe(200);
  });

  test("one person's change never touches another's password", async () => {
    const { cookie } = await anaWithSession();
    await createPassword(cookie, GOOD);
    await orchestrator.createUser({ email: "bia@quintal.local" });
    const bia = await orchestrator.signInAs("bia@quintal.local");
    await createPassword(bia.cookie, OTHER);

    await call("/api/auth/change-password", {
      cookies: [cookie],
      body: { currentPassword: GOOD, newPassword: "ana trocou a senha" },
    });
    expect(
      (await signInWithPassword("bia@quintal.local", OTHER)).response.status,
    ).toBe(200);
  });
});
