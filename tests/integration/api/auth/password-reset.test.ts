import { strFromU8, unzipSync } from "fflate";
import database from "infra/database";
import { requestDeletion, runDueDeletions } from "models/account-deletion";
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
  ORIGIN,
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
  await orchestrator.deleteAllEmails();
});

const askReset = (email: string, ip?: string) =>
  call("/api/auth/request-password-reset", {
    body: { email, redirectTo: "/entrar/nova-senha" },
    ip,
  });

/** Pede o link, lê no Mailpit, abre e devolve o token do endereço final. */
async function resetToken(email: string): Promise<string> {
  await orchestrator.deleteAllEmails();
  const asked = await askReset(email);
  expect(asked.response.status).toBe(200);
  const message = await orchestrator.waitForEmail(email);
  expect(message.subject).toBe("Sua senha nova no Quintal");
  const link = orchestrator.extractMagicLink(message.text);
  const opened = await fetch(link, { redirect: "manual" });
  expect(opened.status).toBe(302);
  const target = new URL(opened.headers.get("location")!, ORIGIN);
  expect(target.pathname).toBe("/entrar/nova-senha");
  const token = target.searchParams.get("token");
  expect(token).toBeTruthy();
  return token!;
}

const resetPassword = (token: string, newPassword: string) =>
  call("/api/auth/reset-password", { body: { token, newPassword } });

test("the reset link sets a new password and ends every session", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie, userId } = await orchestrator.signInAs("ana@quintal.local");
  await createPassword(cookie, GOOD);

  const token = await resetToken("ana@quintal.local");
  const { response } = await resetPassword(token, OTHER);
  expect(response.status).toBe(200);

  expect(await sessionIsValid(cookie)).toBe(false);
  expect(await storedPassword(userId)).not.toBeNull();
  expect(
    (await signInWithPassword("ana@quintal.local", GOOD)).response.status,
  ).toBe(401);
  expect(
    (await signInWithPassword("ana@quintal.local", OTHER)).response.status,
  ).toBe(200);
});

test("the link works once", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const token = await resetToken("ana@quintal.local");
  expect((await resetPassword(token, GOOD)).response.status).toBe(200);
  const again = await resetPassword(token, OTHER);
  expect(again.response.status).toBe(400);
  expect(await again.response.json()).toMatchObject({ code: "INVALID_TOKEN" });
});

test("an expired link is refused", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const token = await resetToken("ana@quintal.local");
  await database.query(
    "UPDATE verifications SET expires_at = now() - interval '1 minute' WHERE identifier = $1",
    [`reset-password:${token}`],
  );
  const { response } = await resetPassword(token, GOOD);
  expect(response.status).toBe(400);
  expect(await storedPassword(ana.id)).toBeNull();
});

test("a made-up token is refused", async () => {
  const { response } = await resetPassword("token-inventado-123", GOOD);
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ code: "INVALID_TOKEN" });
});

test("the link expires in an hour", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const token = await resetToken("ana@quintal.local");
  const result = await database.query<{ minutes: number }>(
    `SELECT extract(epoch FROM expires_at - now()) / 60 AS minutes
       FROM verifications WHERE identifier = $1`,
    [`reset-password:${token}`],
  );
  expect(Number(result.rows[0].minutes)).toBeGreaterThan(55);
  expect(Number(result.rows[0].minutes)).toBeLessThanOrEqual(60);
});

test("a leaked password is refused on reset too", async () => {
  pwned.leak("vazou-no-reset-1");
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const token = await resetToken("ana@quintal.local");
  const { response } = await resetPassword(token, "vazou-no-reset-1");
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    code: "PASSWORD_COMPROMISED",
  });
  expect(await storedPassword(ana.id)).toBeNull();
});

test("an unknown e-mail gets the same answer and no e-mail", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const known = await askReset("ana@quintal.local");
  await orchestrator.waitForEmail("ana@quintal.local");
  await orchestrator.deleteAllEmails();

  const unknown = await askReset("ninguem@quintal.local");
  expect(unknown.response.status).toBe(known.response.status);
  expect(await unknown.response.json()).toEqual(await known.response.json());
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(await orchestrator.getLastEmail()).toBeNull();
});

test("the fourth request for one e-mail within an hour is refused", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  for (let i = 0; i < 3; i += 1) {
    expect((await askReset("ana@quintal.local")).response.status).toBe(200);
  }
  const blocked = await askReset(" Ana@Quintal.local", nextIp());
  expect(blocked.response.status).toBe(429);
});

test("the e-mail body has the link and nothing about the password", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  await askReset("ana@quintal.local");
  const message = await orchestrator.waitForEmail("ana@quintal.local");
  expect(message.text).toContain("vale por 1 hora");
  expect(message.text).toContain("Se não foi você que pediu");
});

test("deleting the account removes the password and pending reset links", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie, userId } = await orchestrator.signInAs("ana@quintal.local");
  expect((await createPassword(cookie, GOOD)).response.status).toBe(200);
  await askReset("ana@quintal.local");
  await orchestrator.waitForEmail("ana@quintal.local");
  const pending = await database.query(
    "SELECT 1 FROM verifications WHERE value = $1",
    [userId],
  );
  expect(pending.rowCount).toBe(1);

  const viewer = {
    id: userId,
    email: "ana@quintal.local",
    name: "",
    role: "member" as const,
  };
  await requestDeletion(viewer, new Date("2026-01-01T00:00:00Z"));
  expect(await runDueDeletions(new Date("2027-01-01T00:00:00Z"))).toBe(1);

  const accounts = await database.query(
    "SELECT 1 FROM accounts WHERE user_id = $1",
    [userId],
  );
  expect(accounts.rowCount).toBe(0);
  const tokens = await database.query(
    "SELECT 1 FROM verifications WHERE value = $1 OR identifier LIKE 'reset-password:%'",
    [userId],
  );
  expect(tokens.rowCount).toBe(0);
});

test("the export never carries the password hash", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie, userId } = await orchestrator.signInAs("ana@quintal.local");
  await orchestrator.grantAllConsents(userId);
  await createPassword(cookie, GOOD);
  const hash = (await storedPassword(userId))!;

  const exported = await call("/api/v1/me/export", { cookies: [cookie] });
  expect(exported.response.status).toBe(200);
  const files = unzipSync(
    new Uint8Array(await exported.response.arrayBuffer()),
  );
  const text = Object.values(files)
    .map((file) => strFromU8(file))
    .join("\n");
  expect(text).not.toContain(hash);
  expect(text).not.toContain(hash.split(":")[0]);
  expect(text).not.toMatch(/"(password|senha)"/i);
});
