import database from "infra/database";
import { setUsername } from "models/username";
import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";
const get = (path: string, cookie?: string) =>
  fetch(`${ORIGIN}${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

async function personWithoutUsername(email: string, consents = true) {
  const person = await orchestrator.createUser({ email });
  await database.query({
    text: "UPDATE users SET username = NULL WHERE id = $1",
    values: [person.id],
  });
  if (consents) await orchestrator.grantAllConsents(person.id);
  const { cookie } = await orchestrator.signInAs(email);
  return { person, cookie };
}

test("without a username the diary sends the person to choose one", async () => {
  const { cookie } = await personWithoutUsername("ana@quintal.local");
  expect((await get("/diario", cookie)).headers.get("location")).toContain(
    "/boas-vindas/usuario",
  );
  const page = await get("/boas-vindas/usuario", cookie);
  expect(page.status).toBe(200);
  const html = await page.text();
  expect(html).toContain('name="username"');
  expect(html).toContain("Escolha seu nome de usuário");
});

test("the username page asks for a session, and for consents first", async () => {
  expect((await get("/boas-vindas/usuario")).headers.get("location")).toContain(
    "/entrar",
  );
  const { cookie } = await personWithoutUsername("bia@quintal.local", false);
  expect(
    (await get("/boas-vindas/usuario", cookie)).headers.get("location"),
  ).toContain("/boas-vindas");
});

test("someone who already has a username goes straight to the diary", async () => {
  const caio = await orchestrator.createUser({ email: "caio@quintal.local" });
  await orchestrator.grantAllConsents(caio.id);
  const { cookie } = await orchestrator.signInAs("caio@quintal.local");
  expect((await get("/diario", cookie)).status).toBe(200);
  expect(
    (await get("/boas-vindas/usuario", cookie)).headers.get("location"),
  ).toContain("/diario");
});

test("the account page shows the current username", async () => {
  const duda = await orchestrator.createUser({
    email: "duda@quintal.local",
    username: "duda",
  });
  await orchestrator.grantAllConsents(duda.id);
  const { cookie } = await orchestrator.signInAs("duda@quintal.local");
  const html = await (await get("/conta", cookie)).text();
  expect(html).toContain('name="username"');
  expect(html).toContain('value="duda"');
});

test("after choosing a username the diary opens", async () => {
  const { person, cookie } = await personWithoutUsername("eva@quintal.local");
  expect((await get("/diario", cookie)).status).toBe(307);
  await setUsername(person, "eva");
  expect((await get("/diario", cookie)).status).toBe(200);
});
