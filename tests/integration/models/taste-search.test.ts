import database from "infra/database";
import { RateLimitError, ServiceError, ValidationError } from "infra/errors";
import type { CatalogEntry } from "lib/taste";
import {
  refreshStaleTmdbItems,
  searchBooks,
  searchFilms,
} from "models/taste-search";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

let ana: Viewer;
let bia: Viewer;

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

const entry = (n: number, extra: Partial<CatalogEntry> = {}): CatalogEntry => ({
  kind: "book",
  provider: "openlibrary",
  externalId: `OL${n}W`,
  title: `Livro ${n}`,
  creator: "Autora",
  year: 1990 + n,
  coverUrl: `https://covers.openlibrary.org/b/id/${n}-M.jpg`,
  snapshot: { authors: ["Autora"], coverId: n },
  ...extra,
});

test("a valid search returns catalog items, stored once per work", async () => {
  const openLibrary = jest.fn().mockResolvedValue([entry(1), entry(2)]);
  const found = await searchBooks(ana, "  livro  ", { openLibrary });
  expect(openLibrary).toHaveBeenCalledWith("livro");
  expect(found).toEqual([
    {
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      kind: "book",
      provider: "openlibrary",
      title: "Livro 1",
      creator: "Autora",
      year: 1991,
      coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
    },
    expect.objectContaining({ title: "Livro 2" }),
  ]);

  // A mesma obra numa busca de outra pessoa: mesma linha, dados atualizados.
  const again = await searchBooks(bia, "livro novo", {
    openLibrary: jest.fn().mockResolvedValue([entry(1, { title: "Novo" })]),
  });
  expect(again[0].id).toBe(found[0].id);
  expect(again[0].title).toBe("Novo");
  const rows = await database.query(
    "SELECT external_id, owner_id FROM taste_items ORDER BY external_id",
  );
  expect(rows.rows).toEqual([
    { external_id: "OL1W", owner_id: null },
    { external_id: "OL2W", owner_id: null },
  ]);
});

test("an empty or long term is a ValidationError, before the limit", async () => {
  const openLibrary = jest.fn();
  for (const q of ["", "   ", "x".repeat(101), 42, undefined]) {
    await expect(
      searchBooks(ana, q as string, { openLibrary }),
    ).rejects.toBeInstanceOf(ValidationError);
  }
  expect(openLibrary).not.toHaveBeenCalled();
});

test("a provider that is down explains what to do", async () => {
  const openLibrary = jest.fn().mockRejectedValue(new ServiceError());
  const error = await searchBooks(ana, "fora do ar", { openLibrary }).catch(
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ServiceError);
  expect((error as ServiceError).message).toBe(
    "A busca de livros está indisponível agora. Você pode escrever o livro à mão.",
  );
});

test("an empty answer is an empty list", async () => {
  await expect(
    searchBooks(ana, "nada", { openLibrary: jest.fn().mockResolvedValue([]) }),
  ).resolves.toEqual([]);
});

// Risco aceito pela pessoa dona (rever antes da M3): o cache é comum a
// todos, então uma resposta instantânea pode revelar que alguém buscou o mesmo
// termo há pouco. O resultado em si não diz quem.
test("the same term from anyone comes from the shared cache", async () => {
  const openLibrary = jest.fn().mockResolvedValue([entry(3)]);
  const first = await searchBooks(ana, "Cache", { openLibrary });
  await searchBooks(ana, "cache ", { openLibrary });
  const fromCache = await searchBooks(bia, "cache", { openLibrary });
  expect(openLibrary).toHaveBeenCalledTimes(1);
  expect(fromCache).toEqual(first);
});

test("no result carries anything about who searched", async () => {
  const [book] = await searchBooks(ana, "quem buscou", {
    openLibrary: jest.fn().mockResolvedValue([entry(5)]),
  });
  expect(Object.keys(book).sort()).toEqual(
    ["coverUrl", "creator", "id", "kind", "provider", "title", "year"].sort(),
  );
  expect(JSON.stringify(book)).not.toContain(ana.id);
  expect(JSON.stringify(book)).not.toContain(ana.email);
  const row = await database.query(
    "SELECT owner_id, snapshot::text AS snapshot FROM taste_items WHERE id = $1",
    [book.id],
  );
  expect(row.rows[0].owner_id).toBeNull();
  expect(row.rows[0].snapshot).not.toContain(ana.id);
});

test("unsafe covers are dropped, the book stays", async () => {
  const [book] = await searchBooks(ana, "capa estranha", {
    openLibrary: jest
      .fn()
      .mockResolvedValue([
        entry(4, { coverUrl: "https://evil.example/b/id/4-M.jpg" }),
      ]),
  });
  expect(book.coverUrl).toBeNull();
});

test("over 30 searches a minute: RateLimitError, and the provider is not called", async () => {
  await database.query({
    text: `INSERT INTO app_rate_limits (key, window_started_at, count)
           VALUES ($1, now(), 30)
           ON CONFLICT (key) DO UPDATE SET window_started_at = now(), count = 30`,
    values: [`books:${bia.id}`],
  });
  const openLibrary = jest.fn();
  await expect(
    searchBooks(bia, "limite", { openLibrary }),
  ).rejects.toBeInstanceOf(RateLimitError);
  expect(openLibrary).not.toHaveBeenCalled();
});

describe("films and series", () => {
  const film = (
    n: number,
    extra: Partial<CatalogEntry> = {},
  ): CatalogEntry => ({
    kind: "film",
    provider: "tmdb",
    externalId: `movie:${n}`,
    title: `Filme ${n}`,
    creator: null,
    year: 2000 + n,
    coverUrl: `https://image.tmdb.org/t/p/w342/p${n}.jpg`,
    snapshot: {},
    ...extra,
  });

  test("a valid search returns films and series from the shared catalog", async () => {
    const tmdb = jest
      .fn()
      .mockResolvedValue([
        film(1),
        film(1, { kind: "series", externalId: "tv:1", title: "Série 1" }),
      ]);
    const found = await searchFilms(ana, "filme", { tmdb });
    expect(found.map((item) => [item.kind, item.provider, item.title])).toEqual(
      [
        ["film", "tmdb", "Filme 1"],
        ["series", "tmdb", "Série 1"],
      ],
    );
    expect(found[0].coverUrl).toBe("https://image.tmdb.org/t/p/w342/p1.jpg");
  });

  test("empty term, provider down (or no key) and the films:<id> limit", async () => {
    await expect(searchFilms(ana, " ", { tmdb: jest.fn() })).rejects.toThrow(
      "Escreva o título de um filme ou de uma série.",
    );
    await expect(
      searchFilms(ana, "fora", {
        tmdb: jest.fn().mockRejectedValue(new ServiceError()),
      }),
    ).rejects.toThrow(
      "A busca de filmes está indisponível agora. Você pode escrever o filme à mão.",
    );
    await database.query({
      text: `INSERT INTO app_rate_limits (key, window_started_at, count)
             VALUES ($1, now(), 30)
             ON CONFLICT (key) DO UPDATE SET window_started_at = now(), count = 30`,
      values: [`films:${ana.id}`],
    });
    await expect(
      searchFilms(ana, "limite", { tmdb: jest.fn() }),
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  test("works older than five months are refreshed, the oldest first", async () => {
    await searchFilms(bia, "antigos", {
      tmdb: jest.fn().mockResolvedValue([film(7), film(8)]),
    });
    await database.query(
      `UPDATE taste_items SET fetched_at = now() - interval '200 days'
       WHERE external_id = 'movie:7'`,
    );
    const fetchItem = jest
      .fn()
      .mockResolvedValue(film(7, { title: "Filme 7 atualizado" }));
    expect(await refreshStaleTmdbItems(new Date(), { fetchItem })).toBe(1);
    expect(fetchItem).toHaveBeenCalledWith("movie:7");
    const row = await database.query(
      `SELECT title, fetched_at > now() - interval '1 minute' AS fresh
       FROM taste_items WHERE external_id = 'movie:7'`,
    );
    expect(row.rows[0]).toEqual({ title: "Filme 7 atualizado", fresh: true });
  });

  test("without a key the refresh stops quietly and changes nothing", async () => {
    await database.query(
      `UPDATE taste_items SET fetched_at = now() - interval '200 days'
       WHERE provider = 'tmdb'`,
    );
    const fetchItem = jest.fn().mockRejectedValue(new ServiceError());
    expect(await refreshStaleTmdbItems(new Date(), { fetchItem })).toBe(0);
    expect(fetchItem).toHaveBeenCalledTimes(2);
  });
});
