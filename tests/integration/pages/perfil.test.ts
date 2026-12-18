import { createMoment, type SongSnapshot } from "models/moment";
import { updateProfile } from "models/profile";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

const song = (title: string, n: number): SongSnapshot => ({
  provider: "itunes",
  providerId: String(n),
  title,
  artist: "Artista",
  album: null,
  artworkUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  url: null,
});

const listen = (viewer: Viewer, title: string, n: number) =>
  createMoment(viewer, {
    kind: "thought",
    body: "Ouvindo.",
    song: song(title, n),
  });

async function signedIn(email: string, username: string) {
  const person = await orchestrator.createUser({ email, username });
  await orchestrator.grantAllConsents(person.id);
  const { cookie } = await orchestrator.signInAs(email);
  return { person, cookie };
}

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("without a session, /eu still asks to sign in", async () => {
  const response = await get("/eu");
  expect(response.headers.get("location")).toContain("/entrar");
});

test("Ana's /eu shows her cover, her @ and her agora, never Bia's", async () => {
  const { person: ana, cookie } = await signedIn(
    "ana@quintal.local",
    "ana_lima",
  );
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await updateProfile(ana, {
    name: "Ana Lima",
    diaryTitle: "Cadernos de Ana",
    bio: "Leio devagar.",
  });
  await listen(ana, "Disco da Ana", 1);
  await listen(bia, "Disco da Bia", 2);

  const response = await get("/eu", cookie);
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toMatch(/<h1[^>]*>Ana Lima<\/h1>/);
  expect(html).toContain("@ana_lima");
  expect(html).toMatch(/data-capa="lisa"/);
  expect(html).toMatch(/<p[^>]*>Cadernos de Ana<\/p>/);
  expect(html).toContain("Leio devagar.");
  expect(html).toMatch(/<h2[^>]*>agora<\/h2>/);
  expect(html).toContain("Disco da Ana");
  expect(html).not.toContain("Disco da Bia");
});

test("/eu keeps the forms on the same sheet, with Editar perfil pointing at them", async () => {
  const { cookie } = await signedIn("caio@quintal.local", "caio");
  const html = await (await get("/eu", cookie)).text();
  expect(html).toMatch(/<a[^>]*href="#editar"/);
  expect(html).toMatch(/id="editar"/);
  expect(html).toContain('name="diary_title"');
  expect(html).toContain('name="cor"');
  expect(html).toMatch(/<a[^>]*href="\/diario"[^>]*>Seu diário<\/a>/);
  expect(html).toMatch(/<a[^>]*href="\/circulo"[^>]*>Círculo<\/a>/);
  // Sem nada registrado, o agora some inteiro: nem título, nem buraco.
  expect(html).not.toMatch(/>agora</);
});
