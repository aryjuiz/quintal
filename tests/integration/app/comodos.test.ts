import { createMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

let anaCookie: string;
let biaCookie: string;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  await orchestrator.grantAllConsents(bia.id);
  ({ cookie: anaCookie } = await orchestrator.signInAs("ana@quintal.local"));
  ({ cookie: biaCookie } = await orchestrator.signInAs("bia@quintal.local"));
  await createMoment(ana, {
    kind: "thought",
    body: "Ouvindo.",
    song: {
      provider: "itunes",
      providerId: "1",
      title: "Disco da Ana",
      artist: "Artista",
      album: null,
      artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
      url: null,
    },
  });
});

test("a room without a session answers like the diary without a session", async () => {
  const room = await get("/comodos/discoteca");
  const diary = await get("/diario");
  expect(room.status).toBe(diary.status);
  expect(room.headers.get("location")).toBe(diary.headers.get("location"));
});

test("an unknown room is a 404", async () => {
  expect((await get("/comodos/cozinha", anaCookie)).status).toBe(404);
});

test("the Biblioteca invites to write about a book", async () => {
  const response = await get("/comodos/biblioteca", anaCookie);
  expect(response.status).toBe(200);
  expect(await response.text()).toContain(
    "Seus livros aparecem aqui quando você escrever sobre um.",
  );
});

test("the Discoteca shows your discs and never someone else's", async () => {
  const own = await get("/comodos/discoteca", anaCookie);
  expect(own.status).toBe(200);
  expect(await own.text()).toContain("Disco da Ana");

  const other = await get("/comodos/discoteca", biaCookie);
  expect(other.status).toBe(200);
  expect(await other.text()).not.toContain("Disco da Ana");
});
