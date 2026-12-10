import database from "infra/database";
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
  const book = await database.query<{ id: string }>({
    text: `INSERT INTO taste_items (kind, provider, external_id, title, creator, year, cover_url)
           VALUES ('book', 'openlibrary', 'OL1W', 'Livro da Ana', 'Autora da Ana', 2019, NULL)
           RETURNING id`,
  });
  await createMoment(ana, {
    kind: "thought",
    body: "Lendo.",
    taste: { itemId: book.rows[0].id, status: "doing", rating: null },
  });
  const film = await database.query<{ id: string }>({
    text: `INSERT INTO taste_items (kind, provider, external_id, title, year, cover_url)
           VALUES ('film', 'tmdb', 'movie:1', 'Filme da Ana', 1998, NULL)
           RETURNING id`,
  });
  await createMoment(ana, {
    kind: "thought",
    body: "Vi.",
    taste: { itemId: film.rows[0].id, status: "done", rating: 4 },
  });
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

test("the Biblioteca shows your books and never someone else's", async () => {
  const own = await get("/comodos/biblioteca", anaCookie);
  expect(own.status).toBe(200);
  const html = await own.text();
  expect(html).toContain("Livro da Ana, Autora da Ana. Abrir a ficha");
  expect(html).toMatch(/<h2[^>]*>Lendo<\/h2>/);

  const other = await get("/comodos/biblioteca", biaCookie);
  expect(other.status).toBe(200);
  const otherHtml = await other.text();
  expect(otherHtml).not.toContain("Livro da Ana");
  expect(otherHtml).toContain(
    "Seus livros aparecem aqui quando você escrever sobre um.",
  );
});

test("the Locadora shows your films and never someone else's", async () => {
  const own = await get("/comodos/locadora", anaCookie);
  expect(own.status).toBe(200);
  const html = await own.text();
  expect(html).toContain("Filme da Ana. Virar a fita");
  expect(html).toMatch(/<h2[^>]*>Vistos<\/h2>/);

  const other = await get("/comodos/locadora", biaCookie);
  expect(other.status).toBe(200);
  const otherHtml = await other.text();
  expect(otherHtml).not.toContain("Filme da Ana");
  expect(otherHtml).toContain(
    "Seus filmes aparecem aqui quando você escrever sobre um.",
  );
});

test("the Discoteca shows your discs and never someone else's", async () => {
  const own = await get("/comodos/discoteca", anaCookie);
  expect(own.status).toBe(200);
  const html = await own.text();
  expect(html).toContain("Disco da Ana");
  expect(html).toContain("Disco da Ana, Artista. Pôr na vitrola");

  const other = await get("/comodos/discoteca", biaCookie);
  expect(other.status).toBe(200);
  const otherHtml = await other.text();
  expect(otherHtml).not.toContain("Disco da Ana");
  expect(otherHtml).toContain(
    "Seus discos aparecem aqui quando você ligar uma música a um registro.",
  );
});

describe("a luz da Biblioteca", () => {
  test("opens with the abajur by default", async () => {
    const html = await (await get("/comodos/biblioteca", anaCookie)).text();
    expect(html).toContain('data-luz="abajur"');
  });

  test("opens with the light saved in the cookie", async () => {
    const html = await (
      await get("/comodos/biblioteca", `${anaCookie}; quintal-luz-livro=dia:40`)
    ).text();
    expect(html).toContain('data-luz="dia"');
    expect(html).toMatch(/style="[^"]*--nivel:\s?0\.4/);
  });

  test("ignores a cookie that is not a light", async () => {
    const html = await (
      await get("/comodos/biblioteca", `${anaCookie}; quintal-luz-livro=lixo`)
    ).text();
    expect(html).toContain('data-luz="abajur"');
  });

  test("someone else's room has no items and no light controls", async () => {
    const html = await (await get("/comodos/biblioteca", biaCookie)).text();
    expect(html).not.toContain("Livro da Ana");
    expect(html).not.toContain("data-luz=");
    expect(html).not.toContain("Luminosidade");
  });
});
