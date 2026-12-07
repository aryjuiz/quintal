import { ServiceError } from "infra/errors";
import { fetchTmdbItem, searchTmdb } from "infra/taste/tmdb";
import fixture from "tests/fixtures/tmdb-search.json";

beforeEach(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("maps films and series; people and odd ids are dropped; posters at w342", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json(fixture));
  const entries = await searchTmdb("matrix", fetchImpl, "chave-v3");
  expect(entries).toEqual([
    {
      kind: "film",
      provider: "tmdb",
      externalId: "movie:603",
      title: "Matrix",
      creator: null,
      year: 1999,
      coverUrl:
        "https://image.tmdb.org/t/p/w342/dXNAPwY7VrqMAo51EKhhCJfaGb5.jpg",
      snapshot: {
        originalTitle: "The Matrix",
        posterPath: "/dXNAPwY7VrqMAo51EKhhCJfaGb5.jpg",
      },
    },
    {
      kind: "series",
      provider: "tmdb",
      externalId: "tv:1396",
      title: "Breaking Bad",
      creator: null,
      year: 2008,
      coverUrl: null,
      snapshot: { originalTitle: "Breaking Bad", posterPath: null },
    },
    {
      kind: "film",
      provider: "tmdb",
      externalId: "movie:9",
      title: "Sem data",
      creator: null,
      year: null,
      coverUrl: null,
      snapshot: { originalTitle: null, posterPath: null },
    },
  ]);
  const [url, init] = fetchImpl.mock.calls[0];
  const parsed = new URL(url);
  expect(parsed.origin + parsed.pathname).toBe(
    "https://api.themoviedb.org/3/search/multi",
  );
  expect(Object.fromEntries(parsed.searchParams)).toEqual({
    query: "matrix",
    language: "pt-BR",
    include_adult: "false",
    page: "1",
    api_key: "chave-v3",
  });
  expect(init.headers.authorization).toBeUndefined();
});

test("a v4 read token goes in the header, never in the address", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json({ results: [] }));
  await searchTmdb("x", fetchImpl, "eyJhbGciOi.token");
  const [url, init] = fetchImpl.mock.calls[0];
  expect(new URL(url).searchParams.has("api_key")).toBe(false);
  expect(init.headers.authorization).toBe("Bearer eyJhbGciOi.token");
});

test("without a key, or with the provider down, it is a ServiceError", async () => {
  const fetchImpl = jest.fn();
  await expect(searchTmdb("x", fetchImpl, undefined)).rejects.toBeInstanceOf(
    ServiceError,
  );
  expect(fetchImpl).not.toHaveBeenCalled();
  await expect(
    searchTmdb(
      "x",
      jest.fn().mockResolvedValue(new Response("", { status: 401 })),
      "k",
    ),
  ).rejects.toBeInstanceOf(ServiceError);
  await expect(
    searchTmdb("x", jest.fn().mockResolvedValue(Response.json({})), "k"),
  ).rejects.toBeInstanceOf(ServiceError);
});

test("one work by its id, for the six-month refresh", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(
    Response.json({
      id: 1396,
      name: "Breaking Bad",
      original_name: "Breaking Bad",
      first_air_date: "2008-01-20",
      poster_path: "/abc.jpg",
    }),
  );
  await expect(fetchTmdbItem("tv:1396", fetchImpl, "k")).resolves.toEqual({
    kind: "series",
    provider: "tmdb",
    externalId: "tv:1396",
    title: "Breaking Bad",
    creator: null,
    year: 2008,
    coverUrl: "https://image.tmdb.org/t/p/w342/abc.jpg",
    snapshot: { originalTitle: "Breaking Bad", posterPath: "/abc.jpg" },
  });
  expect(new URL(fetchImpl.mock.calls[0][0]).pathname).toBe("/3/tv/1396");
  await expect(fetchTmdbItem("person:1", fetchImpl, "k")).resolves.toBeNull();
});
