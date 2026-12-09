import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";

const get = (path: string, cookie: string) =>
  fetch(`${ORIGIN}${path}`, { redirect: "manual", headers: { cookie } });

/** O que o botão "Sair" faz: authClient.signOut(), com o cookie e a origem do navegador. */
const signOut = (cookie: string) =>
  fetch(`${ORIGIN}/api/auth/sign-out`, {
    method: "POST",
    headers: { cookie, origin: ORIGIN, "content-type": "application/json" },
    body: "{}",
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("the profile page offers a sign-out button", async () => {
  const { cookie, userId } = await orchestrator.signInAs("admin@quintal.local");
  await orchestrator.grantAllConsents(userId);
  await orchestrator.giveUsername(userId);
  const html = await (await get("/eu", cookie)).text();
  expect(html).toContain(">Sair<");
});

test("signing out closes the session: the old cookie no longer opens the diary", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie, userId } = await orchestrator.signInAs("ana@quintal.local");
  await orchestrator.grantAllConsents(userId);
  expect((await get("/diario", cookie)).status).toBe(200);

  expect((await signOut(cookie)).status).toBe(200);

  const after = await get("/diario", cookie);
  expect(after.status).toBe(307);
  expect(after.headers.get("location")).toContain("/entrar");
});

test("signing out never touches another person's session", async () => {
  await orchestrator.createUser({ email: "bia@quintal.local" });
  await orchestrator.createUser({ email: "caio@quintal.local" });
  const bia = await orchestrator.signInAs("bia@quintal.local");
  const caio = await orchestrator.signInAs("caio@quintal.local");
  await orchestrator.grantAllConsents(bia.userId);
  await orchestrator.grantAllConsents(caio.userId);

  await signOut(bia.cookie);

  expect((await get("/diario", bia.cookie)).status).toBe(307);
  expect((await get("/diario", caio.cookie)).status).toBe(200);
});
