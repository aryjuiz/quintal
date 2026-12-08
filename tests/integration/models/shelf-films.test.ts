import database from "infra/database";
import { createMoment, deleteMoment } from "models/moment";
import type { TasteInput } from "models/moment-data";
import { listShelfBooks, listShelfFilms } from "models/shelf";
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

async function work(
  kind: "film" | "series" | "book",
  n: number,
  poster = true,
): Promise<string> {
  const provider = kind === "book" ? "openlibrary" : "tmdb";
  const result = await database.query<{ id: string }>({
    text: `INSERT INTO taste_items (kind, provider, external_id, title, year, cover_url)
           VALUES ($1, $2, $3, $4, 1998, $5) RETURNING id`,
    values: [
      kind,
      provider,
      kind === "book" ? `OL${n}W` : `${kind === "film" ? "movie" : "tv"}:${n}`,
      `Obra ${n}`,
      poster && kind !== "book"
        ? `https://image.tmdb.org/t/p/w342/p${n}.jpg`
        : null,
    ],
  });
  return result.rows[0].id;
}

const write = (viewer: Viewer, taste: TasteInput | null) =>
  createMoment(viewer, { kind: "thought", body: "Vi.", taste }, NOW);

test("films and series once each, from the newest entry; books stay out", async () => {
  const film = await work("film", 1);
  await write(ana, { itemId: film, status: "want", rating: null });
  const newer = await write(ana, { itemId: film, status: "done", rating: 4 });
  const series = await work("series", 2, false);
  const watching = await write(ana, {
    itemId: series,
    status: "doing",
    rating: null,
  });
  await write(ana, {
    itemId: await work("book", 3),
    status: "done",
    rating: null,
  });

  expect(await listShelfFilms(ana)).toEqual([
    {
      momentId: watching.id,
      itemId: series,
      kind: "series",
      title: "Obra 2",
      year: 1998,
      posterUrl: null,
      status: "doing",
      rating: null,
      addedAt: watching.createdAt,
    },
    {
      momentId: newer.id,
      itemId: film,
      kind: "film",
      title: "Obra 1",
      year: 1998,
      posterUrl: "https://image.tmdb.org/t/p/w342/p1.jpg",
      status: "done",
      rating: 4,
      addedAt: newer.createdAt,
    },
  ]);
  expect((await listShelfBooks(ana)).map((b) => b.title)).toEqual(["Obra 3"]);
});

test("deleted entries and other people's films stay off", async () => {
  const film = await work("film", 4);
  const gone = await write(ana, { itemId: film, status: "done", rating: null });
  await deleteMoment(ana, gone.id);
  expect(await listShelfFilms(ana)).toEqual([]);
  await write(ana, { itemId: film, status: "again", rating: 5 });
  expect(await listShelfFilms(bia)).toEqual([]);
});

test("the limit stays between 1 and 60", async () => {
  for (let n = 1; n <= 3; n += 1) {
    await write(ana, {
      itemId: await work("film", 100 + n),
      status: "done",
      rating: null,
    });
  }
  expect(await listShelfFilms(ana, { limit: 0 })).toHaveLength(1);
  expect(await listShelfFilms(ana, { limit: 2 })).toHaveLength(2);
});
