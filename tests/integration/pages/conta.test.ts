import database from "infra/database";
import { requestDeletion } from "models/account-deletion";
import { createInvite } from "models/invite";
import { createPassword } from "tests/integration/api/auth/password-helpers";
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

test("without a password, the account page offers to create one", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const html = await (await get("/conta", cookie)).text();
  expect(html).toContain("Senha");
  expect(html).toContain("Criar senha");
  expect(html).toContain('autoComplete="new-password"');
  expect(html).not.toContain("Senha atual");
});

test("with a password, the account page offers to change it", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const created = await createPassword(cookie, "caderno com margem 42");
  expect(created.response.status).toBe(200);
  const html = await (await get("/conta", cookie)).text();
  expect(html).toContain("Trocar senha");
  expect(html).toContain("Senha atual");
  expect(html).not.toContain("Criar senha");
});

test("the sign-in page offers the password next to the e-mail link", async () => {
  const html = await (await get("/entrar")).text();
  expect(html).toContain("Entrar com senha");
  expect(html).toContain("Enviar link de entrada");
});

test("the new-password page asks for the password when there is a token", async () => {
  const html = await (await get("/entrar/nova-senha?token=abc123")).text();
  expect(html).toContain("Senha nova");
  expect(html).toContain('name="newPassword"');
  expect(html).toContain('autoComplete="new-password"');
});

test("the new-password page explains an invalid or missing link", async () => {
  for (const path of [
    "/entrar/nova-senha",
    "/entrar/nova-senha?error=INVALID_TOKEN",
  ]) {
    const response = await get(path);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("Este link venceu ou já foi usado.");
    expect(html).not.toContain('name="newPassword"');
  }
});

describe("invites", () => {
  async function adminSession() {
    const admin = await orchestrator.createUser({
      email: "admin@quintal.local",
      name: "Ary",
    });
    await database.query("UPDATE users SET role = 'admin' WHERE id = $1", [
      admin.id,
    ]);
    await orchestrator.grantAllConsents(admin.id);
    const { cookie } = await orchestrator.signInAs("admin@quintal.local");
    return { admin: { ...admin, role: "admin" as const }, cookie };
  }

  test("the admin sees the invites section with pending ones", async () => {
    const { admin, cookie } = await adminSession();
    const invite = await createInvite(admin);
    const html = await (await get("/conta", cookie)).text();
    expect(html).toContain("Convites");
    expect(html).toContain("Gerar convite");
    expect(html).toContain("Cancelar convite");
    expect(html).not.toContain(invite.token);
  });

  test("a member does not see invites until they open", async () => {
    const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
    await orchestrator.grantAllConsents(ana.id);
    const { cookie } = await orchestrator.signInAs("ana@quintal.local");
    const html = await (await get("/conta", cookie)).text();
    expect(html).not.toContain("Gerar convite");
  });

  test("a valid invite page names who invited and asks for e-mail and password", async () => {
    const { admin } = await adminSession();
    const { token } = await createInvite(admin);
    const response = await get(`/convite/${token}`);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("Ary te convidou para o Quintal");
    expect(html).toContain('name="email"');
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain("Criar minha conta");
  });

  test("a used, canceled or made-up invite page explains, with no form", async () => {
    const { admin } = await adminSession();
    const canceled = await createInvite(admin);
    await database.query(
      "UPDATE invites SET canceled_at = now() WHERE id = $1",
      [canceled.id],
    );
    for (const token of [canceled.token, "z".repeat(43), "curto"]) {
      const response = await get(`/convite/${token}`);
      expect(response.status).toBe(200);
      const html = await response.text();
      expect(html).toContain("Este convite não vale mais.");
      expect(html).not.toContain('name="email"');
      expect(html).not.toContain("Ary");
    }
  });
});
