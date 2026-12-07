import { dayKey, DEFAULT_TZ } from "lib/dates";
import { createMoment } from "models/moment";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: { cookie },
  });

let ana: Viewer;
let anaCookie: string;
let biaCookie: string;
let anasMomentId: string;
const yesterday = new Date(Date.now() - 86_400_000);

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  await orchestrator.grantAllConsents(bia.id);
  ({ cookie: anaCookie } = await orchestrator.signInAs("ana@quintal.local"));
  ({ cookie: biaCookie } = await orchestrator.signInAs("bia@quintal.local"));
  const moment = await createMoment(ana, {
    kind: "thought",
    body: "Segredo da Ana",
    occurredAt: yesterday,
  });
  anasMomentId = moment.id;
  await createMoment(ana, { kind: "idea", body: "Ideia de hoje" });
});

test("only the author opens the edit page; others get a 404", async () => {
  const own = await get(`/diario/${anasMomentId}/editar`, anaCookie);
  expect(own.status).toBe(200);
  expect(await own.text()).toContain("Segredo da Ana");

  const other = await get(`/diario/${anasMomentId}/editar`, biaCookie);
  expect(other.status).toBe(404);
  expect(await other.text()).not.toContain("Segredo da Ana");
  expect((await get("/diario/nao-e-um-id/editar", anaCookie)).status).toBe(404);
});

test("someone else's moments never show in your diary", async () => {
  const html = await (await get("/diario", biaCookie)).text();
  expect(html).not.toContain("Segredo da Ana");
  expect(html).toContain("Escreva o primeiro registro do seu caderno.");
});

test("diary pages ask for consents before anything else", async () => {
  await orchestrator.createUser({ email: "caio@quintal.local" });
  const { cookie } = await orchestrator.signInAs("caio@quintal.local");
  for (const path of [
    "/diario/novo",
    "/eu",
    "/busca",
    `/diario/${anasMomentId}/editar`,
  ]) {
    const response = await get(path, cookie);
    expect(response.headers.get("location")).toContain("/boas-vindas");
  }
});

test("a day link starts the diary at that day", async () => {
  const day = dayKey(yesterday, DEFAULT_TZ);
  const month = day.slice(0, 7);
  const calendar = await (await get(`/diario?mes=${month}`, anaCookie)).text();
  expect(calendar).toContain(`href="/diario?dia=${day}"`);

  const html = await (await get(`/diario?dia=${day}`, anaCookie)).text();
  expect(html).toContain("Segredo da Ana");
  expect(html).not.toContain("Ideia de hoje");
});

test("odd addresses fall back calmly instead of failing", async () => {
  for (const query of [
    "dia=2026-02-31",
    "dia=ontem",
    "cursor=%40%40",
    "mes=2026-13",
    "mes=1800-01",
    "desfazer=nao-e-um-id",
  ]) {
    const response = await get(`/diario?${query}`, anaCookie);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Ideia de hoje");
  }
});

test("a deleted moment can be brought back from the notice", async () => {
  const html = await (
    await get(`/diario?desfazer=${anasMomentId}`, anaCookie)
  ).text();
  expect(html).toContain("Momento excluído.");
  expect(html).toContain("Desfazer");
});

test("the chosen mode reaches the html element", async () => {
  const dark = await get("/eu", `${anaCookie}; quintal-tema=dark`);
  expect(await dark.text()).toMatch(/<html[^>]*data-theme="dark"/);
  const bogus = await get("/eu", `${anaCookie}; quintal-tema=roxo`);
  expect(await bogus.text()).not.toMatch(/<html[^>]*data-theme=/);
});
