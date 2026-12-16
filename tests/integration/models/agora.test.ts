import database from "infra/database";
import { findAgora } from "models/agora";
import { createMoment, deleteMoment, type SongSnapshot } from "models/moment";
import type { TasteInput } from "models/moment-data";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T15:00:00Z");
let ana: Viewer;
let bia: Viewer;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

async function work(kind: "film" | "book", n: number): Promise<string> {
  const result = await database.query<{ id: string }>({
    text: `INSERT INTO taste_items (kind, provider, external_id, title, year, cover_url)
           VALUES ($1, $2, $3, $4, 1998, NULL) RETURNING id`,
    values: [
      kind,
      kind === "book" ? "openlibrary" : "tmdb",
      kind === "book" ? `OL${n}W` : `movie:${n}`,
      `Obra ${n}`,
    ],
  });
  return result.rows[0].id;
}

const song = (n: number): SongSnapshot => ({
  provider: "itunes",
  providerId: String(n),
  title: `Música ${n}`,
  artist: "Artista",
  album: null,
  artworkUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  url: null,
});

const writeTaste = (viewer: Viewer, taste: TasteInput) =>
  createMoment(viewer, { kind: "thought", body: "Hoje.", taste }, NOW);
const writeSong = (viewer: Viewer, n: number) =>
  createMoment(
    viewer,
    { kind: "thought", body: "Ouvindo.", song: song(n) },
    NOW,
  );

test("no entries, no agora", async () => {
  expect(await findAgora(ana)).toEqual([]);
});

test("disc, book and film come in that order, with their verbs", async () => {
  await writeTaste(ana, {
    itemId: await work("film", 1),
    status: "done",
    rating: null,
  });
  await writeTaste(ana, {
    itemId: await work("book", 2),
    status: "doing",
    rating: null,
  });
  await writeSong(ana, 3);
  const agora = await findAgora(ana);
  expect(agora.map((a) => [a.comodo, a.verbo, a.item.title])).toEqual([
    ["disco", "Ouvindo", "Música 3"],
    ["livro", "Lendo", "Obra 2"],
    ["filme", "Vi por último", "Obra 1"],
  ]);
});

test("a book being read wins over a newer finished one", async () => {
  await writeTaste(ana, {
    itemId: await work("book", 1),
    status: "doing",
    rating: null,
  });
  await writeTaste(ana, {
    itemId: await work("book", 2),
    status: "done",
    rating: null,
  });
  const agora = await findAgora(ana);
  expect(agora).toHaveLength(1);
  expect(agora[0].verbo).toBe("Lendo");
  expect(agora[0].item.title).toBe("Obra 1");
});

test("only finished books: the newest, as the last read", async () => {
  await writeTaste(ana, {
    itemId: await work("book", 1),
    status: "done",
    rating: null,
  });
  await writeTaste(ana, {
    itemId: await work("book", 2),
    status: "done",
    rating: null,
  });
  await writeTaste(ana, {
    itemId: await work("book", 3),
    status: "want",
    rating: null,
  });
  const agora = await findAgora(ana);
  expect(agora.map((a) => [a.verbo, a.item.title])).toEqual([
    ["Li por último", "Obra 2"],
  ]);
});

test("films want stays out; again counts as seen", async () => {
  await writeTaste(ana, {
    itemId: await work("film", 1),
    status: "again",
    rating: 5,
  });
  await writeTaste(ana, {
    itemId: await work("film", 2),
    status: "want",
    rating: null,
  });
  const agora = await findAgora(ana);
  expect(agora.map((a) => [a.comodo, a.verbo, a.item.title])).toEqual([
    ["filme", "Vi por último", "Obra 1"],
  ]);
});

test("nothing from Bia shows for Ana", async () => {
  await writeSong(bia, 1);
  await writeTaste(bia, {
    itemId: await work("book", 1),
    status: "doing",
    rating: null,
  });
  await writeTaste(bia, {
    itemId: await work("film", 2),
    status: "done",
    rating: null,
  });
  expect(await findAgora(ana)).toEqual([]);
});

test("deleted entries do not show", async () => {
  const disc = await writeSong(ana, 1);
  const book = await writeTaste(ana, {
    itemId: await work("book", 1),
    status: "doing",
    rating: null,
  });
  const film = await writeTaste(ana, {
    itemId: await work("film", 2),
    status: "done",
    rating: null,
  });
  await deleteMoment(ana, disc.id);
  await deleteMoment(ana, book.id);
  await deleteMoment(ana, film.id);
  expect(await findAgora(ana)).toEqual([]);
});

test("a reread book counts as the last read", async () => {
  await writeTaste(ana, {
    itemId: await work("book", 1),
    status: "again",
    rating: null,
  });
  const agora = await findAgora(ana);
  expect(agora.map((a) => [a.verbo, a.item.title])).toEqual([
    ["Li por último", "Obra 1"],
  ]);
});
