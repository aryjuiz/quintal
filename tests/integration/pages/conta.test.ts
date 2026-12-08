import { requestDeletion } from "models/account-deletion";
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

const BANNER = "Sua conta será excluída em";

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("the account page offers deletion with a typed confirmation", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const html = await (await get("/conta", cookie)).text();
  expect(html).toContain("Excluir minha conta");
  expect(html).toContain(
    "Sua conta e tudo o que você escreveu serão apagados em 7 dias. Até lá, é só entrar de novo e tocar em Cancelar exclusão.",
  );
  expect(html).toContain('name="confirmacao"');
  expect(html).not.toContain(BANNER);
  expect(await (await get("/diario", cookie)).text()).not.toContain(BANNER);
});

test("after asking, signing in again shows the banner with the cancel button", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  await requestDeletion(ana, new Date());
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");

  for (const path of ["/diario", "/conta"]) {
    const html = await (await get(path, cookie)).text();
    expect(html).toContain("Sua conta será excluída em 7 dias.");
    expect(html).toContain("Cancelar exclusão");
  }
  // Com a exclusão marcada, /conta não pede de novo.
  expect(await (await get("/conta", cookie)).text()).not.toContain(
    'name="confirmacao"',
  );
});

test("without consents, the welcome page still shows how to cancel", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await requestDeletion(ana, new Date());
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const welcome = await get("/boas-vindas", cookie);
  expect(welcome.status).toBe(200);
  const html = await welcome.text();
  expect(html).toContain(BANNER);
  expect(html).toContain("Cancelar exclusão");
});

test("the sign-in page confirms a scheduled deletion calmly", async () => {
  const html = await (await get("/entrar?aviso=exclusao-agendada")).text();
  expect(html).toContain("Pedido recebido.");
  expect(html).toContain("é só entrar de novo e tocar em Cancelar exclusão");
});

test("lists my passkeys by name and date in Portuguese, never someone else's", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  const mine = await orchestrator.createPasskey(ana.id, {
    name: "iPhone da Ana",
    createdAt: new Date("2026-12-04T15:30:00Z"),
  });
  await orchestrator.createPasskey(bia.id, { name: "Mac da Bia" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");

  const html = await (await get("/conta", cookie)).text();
  expect(html).toContain("Passkeys");
  expect(html).toContain("iPhone da Ana");
  expect(html).toContain("4 de dezembro de 2026");
  expect(html).toContain("Criar passkey");
  expect(html).not.toContain("Mac da Bia");
  expect(html).not.toContain(mine.publicKey);
});

test("without passkeys, the account page says so and still offers one", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const html = await (await get("/conta", cookie)).text();
  expect(html).toContain("Nenhuma passkey ainda.");
  expect(html).toContain("Criar passkey");
});

test("the sign-in page offers the passkey above the email", async () => {
  const html = await (await get("/entrar")).text();
  const passkey = html.indexOf("Entrar com passkey");
  expect(passkey).toBeGreaterThan(-1);
  expect(passkey).toBeLessThan(html.indexOf('name="email"'));
});
