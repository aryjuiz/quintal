import { createMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

const MESSAGE = "Não encontramos isso.";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("an unknown address gets the themed Portuguese 404 with a way in", async () => {
  const response = await get("/nao-existe");
  expect(response.status).toBe(404);
  const html = await response.text();
  expect(html).toContain(MESSAGE);
  expect(html).toContain('href="/entrar"');
  expect(html).not.toContain("could not be found");
});

test("signed in, the 404 offers the way back to the diary", async () => {
  const { cookie, userId } = await orchestrator.signInAs("admin@quintal.local");
  await orchestrator.grantAllConsents(userId);
  const html = await (await get("/nao-existe", cookie)).text();
  expect(html).toContain(MESSAGE);
  expect(html).toContain('href="/diario"');
});

test("a moment that does not exist and one the viewer cannot see look the same", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  const { cookie, userId } = await orchestrator.signInAs("bia@quintal.local");
  await orchestrator.grantAllConsents(userId);
  expect(bia.id).toBe(userId);
  const hers = await createMoment(ana, {
    kind: "thought",
    body: "segredo da Ana",
  });

  const missing = await get(
    "/diario/00000000-0000-4000-8000-000000000000/editar",
    cookie,
  );
  const forbidden = await get(`/diario/${hers.id}/editar`, cookie);

  expect(missing.status).toBe(404);
  expect(forbidden.status).toBe(404);
  const [a, b] = [await missing.text(), await forbidden.text()];
  expect(a).toContain(MESSAGE);
  expect(b).toContain(MESSAGE);
  expect(b).not.toContain("segredo da Ana");
});
