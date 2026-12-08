import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import {
  createMoment,
  findMomentForViewer,
  listDiary,
  updateMoment,
  type MomentInput,
} from "models/moment";
import type { TasteInput } from "models/moment-data";
import { searchBooks, searchFilms } from "models/taste-search";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T15:00:00Z");
let ana: Viewer;
let bia: Viewer;
let bookId: string;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  const [book] = await searchBooks(ana, `sertão ${Math.random()}`, {
    openLibrary: jest.fn().mockResolvedValue([
      {
        kind: "book",
        provider: "openlibrary",
        externalId: "OL1756937W",
        title: "Grande sertão",
        creator: "João Guimarães Rosa",
        year: 1956,
        coverUrl: "https://covers.openlibrary.org/b/id/13909068-M.jpg",
        snapshot: {},
      },
    ]),
  });
  bookId = book.id;
});

const write = (
  viewer: Viewer,
  taste: TasteInput | null | undefined,
  extra: Partial<MomentInput> = {},
) =>
  createMoment(
    viewer,
    { kind: "thought", body: "Terminei hoje.", taste, ...extra },
    NOW,
  );

const manual = (title = "Caderno da avó") => ({
  manual: { kind: "book" as const, title, creator: null, year: 1950 },
});

test("a moment can carry a book from the catalog, with status and rating", async () => {
  const moment = await write(ana, {
    itemId: bookId,
    status: "done",
    rating: 4.5,
  });
  expect(moment.taste).toEqual({
    item: {
      id: bookId,
      kind: "book",
      provider: "openlibrary",
      title: "Grande sertão",
      creator: "João Guimarães Rosa",
      year: 1956,
      coverUrl: "https://covers.openlibrary.org/b/id/13909068-M.jpg",
    },
    status: "done",
    rating: 4.5,
  });
  expect((await findMomentForViewer(ana, moment.id)).taste).toEqual(
    moment.taste,
  );
  const page = await listDiary(ana);
  expect(page.items[0].taste?.item.title).toBe("Grande sertão");
});

test("without a book the moment has no taste", async () => {
  expect((await write(ana, undefined)).taste).toBeNull();
  expect((await write(ana, null)).taste).toBeNull();
});

test("a book written by hand belongs to whoever wrote it", async () => {
  const moment = await write(ana, {
    ...manual(),
    status: "doing",
    rating: null,
  });
  expect(moment.taste).toEqual({
    item: {
      id: expect.any(String),
      kind: "book",
      provider: "manual",
      title: "Caderno da avó",
      creator: null,
      year: 1950,
      coverUrl: null,
    },
    status: "doing",
    rating: null,
  });
  const owner = await database.query(
    "SELECT owner_id FROM taste_items WHERE id = $1",
    [moment.taste?.item.id],
  );
  expect(owner.rows[0].owner_id).toBe(ana.id);

  // Outra pessoa não reaproveita o livro escrito à mão de alguém.
  await expect(
    write(bia, { itemId: moment.taste!.item.id, status: "done", rating: null }),
  ).rejects.toThrow("Obra inválida.");
});

test("unknown items, statuses and ratings are refused", async () => {
  const cases: unknown[] = [
    {
      itemId: "00000000-0000-4000-8000-000000000000",
      status: "done",
      rating: null,
    },
    { itemId: "não é uuid", status: "done", rating: null },
    { itemId: bookId, status: "watched", rating: null },
    { itemId: bookId, status: "done", rating: 6 },
    { itemId: bookId, status: "want", rating: 3 },
    { ...manual(""), status: "done", rating: null },
    {
      manual: { kind: "podcast", title: "X", creator: null, year: null },
      status: "done",
      rating: null,
    },
    { status: "done", rating: null },
    "livro",
  ];
  for (const taste of cases) {
    await expect(write(ana, taste as TasteInput)).rejects.toBeInstanceOf(
      ValidationError,
    );
  }
  const count = await database.query("SELECT count(*)::int AS n FROM moments");
  expect(count.rows[0].n).toBe(0);
});

describe("editing", () => {
  test("changes the status and the rating; leaving the book out keeps it", async () => {
    const moment = await write(ana, {
      itemId: bookId,
      status: "doing",
      rating: null,
    });
    const read = await updateMoment(
      ana,
      moment.id,
      {
        kind: "thought",
        body: "Acabei.",
        taste: { itemId: bookId, status: "again", rating: 5 },
      },
      NOW,
    );
    expect(read.taste).toMatchObject({ status: "again", rating: 5 });
    const kept = await updateMoment(
      ana,
      moment.id,
      { kind: "thought", body: "Só o texto." },
      NOW,
    );
    expect(kept.taste).toEqual(read.taste);
  });

  test("null takes the book off; a hand-written book with no moment left is deleted", async () => {
    const moment = await write(ana, { ...manual(), status: "done", rating: 3 });
    const itemId = moment.taste!.item.id;
    // Manter o mesmo livro escrito à mão pelo id dele é permitido ao dono.
    await updateMoment(
      ana,
      moment.id,
      {
        kind: "thought",
        body: "De novo.",
        taste: { itemId, status: "again", rating: 4 },
      },
      NOW,
    );
    const cleared = await updateMoment(
      ana,
      moment.id,
      { kind: "thought", body: "Sem livro.", taste: null },
      NOW,
    );
    expect(cleared.taste).toBeNull();
    const left = await database.query(
      "SELECT id FROM taste_items WHERE id = $1",
      [itemId],
    );
    expect(left.rowCount).toBe(0);
    // O livro do catálogo fica: é de todo mundo.
    const other = await write(ana, {
      itemId: bookId,
      status: "done",
      rating: null,
    });
    await updateMoment(
      ana,
      other.id,
      { kind: "thought", body: "x", taste: null },
      NOW,
    );
    const catalog = await database.query(
      "SELECT id FROM taste_items WHERE id = $1",
      [bookId],
    );
    expect(catalog.rowCount).toBe(1);
  });
});

describe("someone who cannot see the moment", () => {
  test("never sees the book or the rating: 404 and an empty diary", async () => {
    const moment = await write(ana, {
      itemId: bookId,
      status: "done",
      rating: 4,
    });
    await expect(findMomentForViewer(bia, moment.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect((await listDiary(bia)).items).toEqual([]);
    await expect(
      updateMoment(
        bia,
        moment.id,
        {
          kind: "thought",
          body: "x",
          taste: { itemId: bookId, status: "want", rating: null },
        },
        NOW,
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect((await findMomentForViewer(ana, moment.id)).taste?.status).toBe(
      "done",
    );
  });
});

describe("films and series", () => {
  async function work(kind: "film" | "series", externalId: string) {
    const [item] = await searchFilms(ana, `obra ${Math.random()}`, {
      tmdb: jest.fn().mockResolvedValue([
        {
          kind,
          provider: "tmdb",
          externalId,
          title: kind === "film" ? "Central do Brasil" : "Cidade dos Homens",
          creator: null,
          year: 1998,
          coverUrl: null,
          snapshot: {},
        },
      ]),
    });
    return item.id;
  }

  test("a film is seen or seen again, never in progress; a series can be", async () => {
    const filmId = await work("film", "movie:666");
    const seriesId = await work("series", "tv:666");
    const seen = await write(ana, {
      itemId: filmId,
      status: "again",
      rating: 5,
    });
    expect(seen.taste).toMatchObject({
      item: { kind: "film", provider: "tmdb", title: "Central do Brasil" },
      status: "again",
      rating: 5,
    });
    await expect(
      write(ana, { itemId: filmId, status: "doing", rating: null }),
    ).rejects.toThrow("Obra inválida.");
    const watching = await write(ana, {
      itemId: seriesId,
      status: "doing",
      rating: null,
    });
    expect(watching.taste?.item.kind).toBe("series");
  });

  test("a film written by hand, and wanting a film has no rating yet", async () => {
    const manualFilm = await write(ana, {
      manual: {
        kind: "film",
        title: "Curta da escola",
        creator: "Ana",
        year: 2004,
      },
      status: "done",
      rating: 3,
    });
    expect(manualFilm.taste?.item).toMatchObject({
      kind: "film",
      provider: "manual",
      creator: "Ana",
    });
    await expect(
      write(ana, {
        itemId: await work("film", "movie:667"),
        status: "want",
        rating: 2,
      }),
    ).rejects.toThrow("A nota fica para depois de ver.");
  });

  test("someone who cannot see the moment never sees the film", async () => {
    const moment = await write(ana, {
      itemId: await work("film", "movie:668"),
      status: "done",
      rating: 4,
    });
    await expect(findMomentForViewer(bia, moment.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect((await listDiary(bia)).items).toEqual([]);
  });
});
