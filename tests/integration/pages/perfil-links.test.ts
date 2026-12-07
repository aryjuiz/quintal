import { updateProfile } from "models/profile";
import orchestrator from "tests/orchestrator";

// WCAG 2.5.3 (Rótulo no nome): quem usa controle por voz fala o texto que vê.
// O nome acessível de um link precisa conter esse texto, na mesma ordem.

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

async function diaryHtml(): Promise<string> {
  const ana = await orchestrator.createUser({
    email: "ana@quintal.local",
    name: "Ana Lima",
  });
  await orchestrator.grantAllConsents(ana.id);
  await updateProfile(ana, { name: "Ana Lima", diaryTitle: "Cadernos de Ana" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const response = await fetch("http://localhost:3000/diario", {
    redirect: "manual",
    headers: { cookie },
  });
  expect(response.status).toBe(200);
  return response.text();
}

test("the side menu profile link takes its name from the text it shows", async () => {
  const html = await diaryHtml();
  const menuLink = html.match(
    /<a\b[^>]*__person[^>]*>(?:(?!<\/a>).)*<\/a>/,
  )?.[0];
  expect(menuLink).toBeDefined();
  expect(menuLink).not.toContain("aria-label");
  expect(menuLink).toMatch(
    /Ana Lima<\/b>.*Cadernos de Ana<\/span>.*, seu perfil</,
  );
});

test("the diary header avatar takes its name from text, not aria-label", async () => {
  const html = await diaryHtml();
  const header = html.match(
    /<a\b[^>]*avatarLink[^>]*>(?:(?!<\/a>).)*<\/a>/,
  )?.[0];
  expect(header).toBeDefined();
  expect(header).not.toContain("aria-label");
  expect(header).toContain(">Seu perfil</span>");
});
