import database from "infra/database";
import { createMoment, deleteMoment } from "models/moment";
import type { TasteInput } from "models/moment-data";
import { listShelfBooks } from "models/shelf";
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

/** Um livro do catálogo, direto no banco (a busca tem o próprio teste). */
async function book(n: number, cover = true): Promise<string> {
  const result = await database.query<{ id: string }>({
    text: `INSERT INTO taste_items (kind, provider, external_id, title, creator, year, cover_url)
           VALUES ('book', 'openlibrary', $1, $2, 'Autora', 2000, $3) RETURNING id`,
    values: [
      `OL${n}W`,
      `Livro ${n}`,
      cover ? `https://covers.openlibrary.org/b/id/${n}-M.jpg` : null,
    ],
  });
  return result.rows[0].id;
}

const write = (viewer: Viewer, taste: TasteInput | null) =>
  createMoment(viewer, { kind: "thought", body: "Lendo.", taste }, NOW);

test("each book once, from its newest entry, with status and rating", async () => {
  const id = await book(1);
  await write(ana, { itemId: id, status: "doing", rating: null });
  const newer = await write(ana, { itemId: id, status: "done", rating: 4.5 });
  expect(await listShelfBooks(ana)).toEqual([
    {
      momentId: newer.id,
      itemId: id,
      title: "Livro 1",
      author: "Autora",
      year: 2000,
      coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
      status: "done",
      rating: 4.5,
      addedAt: newer.createdAt,
    },
  ]);
});

test("books without a cover and hand-written books stay on the shelf", async () => {
  await write(ana, {
    itemId: await book(2, false),
    status: "want",
    rating: null,
  });
  await write(ana, {
    manual: { kind: "book", title: "Caderno", creator: null, year: null },
    status: "done",
    rating: null,
  });
  const books = await listShelfBooks(ana);
  expect(books.map((b) => [b.title, b.coverUrl, b.status])).toEqual([
    ["Caderno", null, "done"],
    ["Livro 2", null, "want"],
  ]);
});

test("entries without a book and deleted entries stay off", async () => {
  await write(ana, null);
  const gone = await write(ana, {
    itemId: await book(3),
    status: "done",
    rating: null,
  });
  await deleteMoment(ana, gone.id);
  expect(await listShelfBooks(ana)).toEqual([]);
});

test("someone else never sees another person's books, even the same work", async () => {
  const id = await book(4);
  await write(ana, { itemId: id, status: "done", rating: 5 });
  expect(await listShelfBooks(bia)).toEqual([]);
  await write(bia, { itemId: id, status: "want", rating: null });
  const [biaBook] = await listShelfBooks(bia);
  expect(biaBook).toMatchObject({ status: "want", rating: null });
});

test("the limit stays between 1 and 60, 24 by default", async () => {
  for (let n = 1; n <= 62; n += 1) {
    await write(ana, {
      itemId: await book(100 + n),
      status: "done",
      rating: null,
    });
  }
  expect(await listShelfBooks(ana)).toHaveLength(24);
  expect(await listShelfBooks(ana, { limit: 1000 })).toHaveLength(60);
  expect(await listShelfBooks(ana, { limit: 0 })).toHaveLength(1);
  const [newest] = await listShelfBooks(ana, { limit: 1 });
  expect(newest.title).toBe("Livro 162");
});
