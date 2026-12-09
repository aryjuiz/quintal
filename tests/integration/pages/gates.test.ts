import { revokeConsent } from "models/consent";
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("the diary asks for sign in, then for consents, then opens", async () => {
  expect((await get("/diario")).headers.get("location")).toContain("/entrar");
  const { cookie, userId } = await orchestrator.signInAs("admin@quintal.local");
  expect((await get("/diario", cookie)).headers.get("location")).toContain(
    "/boas-vindas",
  );
  await orchestrator.grantAllConsents(userId);
  expect((await get("/diario", cookie)).headers.get("location")).toContain(
    "/boas-vindas/usuario",
  );
  await orchestrator.giveUsername(userId);
  expect((await get("/diario", cookie)).status).toBe(200);
});

test("withdrawing the sensitive data consent closes the diary again", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie, userId } = await orchestrator.signInAs("ana@quintal.local");
  await orchestrator.grantAllConsents(userId);
  await revokeConsent(userId, "sensitive_data");
  expect((await get("/diario", cookie)).headers.get("location")).toContain(
    "/boas-vindas",
  );
});

test("the welcome page needs a session but no consent", async () => {
  expect((await get("/boas-vindas")).headers.get("location")).toContain(
    "/entrar",
  );
  await orchestrator.createUser({ email: "bia@quintal.local" });
  const { cookie } = await orchestrator.signInAs("bia@quintal.local");
  const welcome = await get("/boas-vindas", cookie);
  expect(welcome.status).toBe(200);
  expect(await welcome.text()).toContain("Antes de começar");
});

test("the home page sends a signed in person to the diary", async () => {
  const { cookie } = await orchestrator.signInAs("admin@quintal.local");
  expect((await get("/", cookie)).headers.get("location")).toContain("/diario");
  const anonymous = await get("/");
  expect(anonymous.status).toBe(200);
  expect(await anonymous.text()).toContain('href="/entrar"');
});

test("legal pages are public and name the data protection contact", async () => {
  const privacy = await get("/privacidade");
  expect(privacy.status).toBe(200);
  const html = await privacy.text();
  expect(html).toContain("Encarregado");
  expect(html).toContain("privacidade@quintal.local");
  expect((await get("/termos")).status).toBe(200);
});

test("the sign-in page explains an expired link", async () => {
  expect(await (await get("/entrar?erro=link-invalido")).text()).toContain(
    "Esse link expirou ou já foi usado. Peça um novo.",
  );
});

test("the empty search page says what to search for and who sees it", async () => {
  const { cookie } = await orchestrator.signInAs("admin@quintal.local");
  const html = await (await get("/busca", cookie)).text();
  expect(html).toContain("Procure uma palavra de qualquer momento seu.");
  expect(html).toContain("Só você vê o que aparece aqui.");
});
