import database from "infra/database";
import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";
const SIGN_IN = `${ORIGIN}/api/auth/sign-in/magic-link`;
// O fetch do Node manda `sec-fetch-mode: cors` sem `Origin`, e o Better Auth
// recusa (proteção contra CSRF). Um navegador sempre manda o Origin.
const ask = (email: string, ip: string) =>
  fetch(SIGN_IN, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
      origin: ORIGIN,
    },
    body: JSON.stringify({
      email,
      callbackURL: "/diario",
      errorCallbackURL: "/entrar?erro=link-invalido",
    }),
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

beforeEach(async () => {
  await orchestrator.deleteAllEmails();
});

test("the admin gets a link and becomes admin on first use", async () => {
  expect((await ask("Admin@Quintal.Local ", "10.0.0.1")).status).toBe(200);
  const email = await orchestrator.waitForEmail("admin@quintal.local");
  expect(email?.subject).toBe("Seu link para entrar no Quintal");
  expect(email?.to).toEqual(["admin@quintal.local"]);

  const link = orchestrator.extractMagicLink(email!.text);
  const verify = await fetch(link, { redirect: "manual" });
  expect(verify.status).toBe(302);
  expect(verify.headers.get("location")).toContain("/diario");
  expect(verify.headers.get("set-cookie")).toContain("quintal.session_token=");

  const user = await database.query(
    "SELECT role FROM users WHERE email = 'admin@quintal.local'",
  );
  expect(user.rows).toEqual([{ role: "admin" }]);

  const reused = await fetch(link, { redirect: "manual" });
  expect(reused.headers.get("location")).toContain(
    "/entrar?erro=link-invalido",
  );
});

test("an unknown email gets the same answer and no email", async () => {
  const known = await ask("admin@quintal.local", "10.0.0.2");
  const unknown = await ask("estranho@exemplo.com", "10.0.0.3");
  expect(unknown.status).toBe(known.status);
  expect(await unknown.json()).toEqual(await known.json());
  await orchestrator.waitForEmail("admin@quintal.local");
  await orchestrator.deleteAllEmails();
  await ask("outro-estranho@exemplo.com", "10.0.0.4");
  expect(await orchestrator.getLastEmail()).toBeNull();
  const users = await database.query(
    "SELECT count(*)::int AS total FROM users WHERE email LIKE '%estranho%'",
  );
  expect(users.rows[0].total).toBe(0);
});

test("a fourth request in the same minute is rate limited", async () => {
  const statuses = [];
  for (let attempt = 0; attempt < 4; attempt++)
    statuses.push((await ask("admin@quintal.local", "10.9.9.9")).status);
  expect(statuses).toEqual([200, 200, 200, 429]);
});

test("an existing member gets a link", async () => {
  const member = await orchestrator.createUser({ email: "bia@exemplo.com" });
  expect((await ask("Bia@Exemplo.com", "10.0.1.1")).status).toBe(200);
  const email = await orchestrator.waitForEmail("bia@exemplo.com");
  expect(email?.to).toEqual([member.email]);
  expect(email?.subject).toBe("Seu link para entrar no Quintal");
});

test("an unknown email leaves no pending verification behind", async () => {
  expect((await ask("sumido@exemplo.com", "10.0.1.2")).status).toBe(200);
  const pending = await database.query(
    "SELECT count(*)::int AS total FROM verifications WHERE value LIKE '%sumido@exemplo.com%'",
  );
  expect(pending.rows[0].total).toBe(0);
});

test("a forged link for an unknown email creates no user and no session", async () => {
  await database.query(
    `INSERT INTO verifications (id, identifier, value, expires_at)
     VALUES ('forjada', 'magic-link:forjado',
       '{"type":"magic-link","email":"intruso@exemplo.com"}',
       now() + interval '5 minutes')`,
  );
  const verify = await fetch(
    `${ORIGIN}/api/auth/magic-link/verify?token=forjado&callbackURL=%2Fdiario&errorCallbackURL=%2Fentrar%3Ferro%3Dlink-invalido`,
    { redirect: "manual", headers: { "x-forwarded-for": "10.0.1.3" } },
  );
  expect(verify.status).toBe(302);
  expect(verify.headers.get("location")).toContain(
    "/entrar?erro=link-invalido",
  );
  expect(verify.headers.get("set-cookie") ?? "").not.toContain(
    "quintal.session_token=",
  );
  const users = await database.query(
    "SELECT count(*)::int AS total FROM users WHERE email = 'intruso@exemplo.com'",
  );
  expect(users.rows[0].total).toBe(0);
});

test("a name sent with the link request never becomes the account name", async () => {
  await database.query("DELETE FROM users WHERE email = 'admin@quintal.local'");
  const asked = await fetch(SIGN_IN, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "10.0.1.4",
      origin: ORIGIN,
    },
    body: JSON.stringify({
      email: "admin@quintal.local",
      name: "x".repeat(500),
      callbackURL: "/diario",
    }),
  });
  expect(asked.status).toBe(200);
  const email = await orchestrator.waitForEmail("admin@quintal.local");
  const verify = await fetch(orchestrator.extractMagicLink(email!.text), {
    redirect: "manual",
    headers: { "x-forwarded-for": "10.0.1.4" },
  });
  expect(verify.headers.get("set-cookie")).toContain("quintal.session_token=");
  const user = await database.query(
    "SELECT name FROM users WHERE email = 'admin@quintal.local'",
  );
  expect(user.rows).toEqual([{ name: "" }]);
});
