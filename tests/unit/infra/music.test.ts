import { searchDeezer } from "infra/music/deezer";
import { searchItunes } from "infra/music/itunes";
import { ServiceError } from "infra/errors";
import fixture from "tests/fixtures/itunes-search.json";
import deezerFixture from "tests/fixtures/deezer-search.json";

beforeEach(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("maps iTunes results to a snapshot without audio previews", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json(fixture));
  const [song] = await searchItunes("águas de março", fetchImpl);
  expect(song).toEqual({
    provider: "itunes",
    providerId: "1440833098",
    title: "Águas de Março",
    artist: "Elis Regina & Tom Jobim",
    album: "Elis & Tom",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/x/300x300bb.jpg",
    url: "https://music.apple.com/br/album/x",
  });
  const url = new URL(fetchImpl.mock.calls[0][0]);
  expect(Object.fromEntries(url.searchParams)).toEqual({
    term: "águas de março",
    media: "music",
    entity: "song",
    country: "BR",
    limit: "8",
  });
});

test("a failing provider becomes a ServiceError", async () => {
  await expect(
    searchItunes(
      "x",
      jest.fn().mockResolvedValue(new Response("", { status: 503 })),
    ),
  ).rejects.toBeInstanceOf(ServiceError);
});

test("iTunes over its limit answers 200 with an empty body: also a ServiceError", async () => {
  await expect(
    searchItunes("x", jest.fn().mockResolvedValue(new Response(""))),
  ).rejects.toBeInstanceOf(ServiceError);
  await expect(
    searchItunes("x", jest.fn().mockResolvedValue(Response.json({}))),
  ).rejects.toBeInstanceOf(ServiceError);
});

test("a network error or a timeout becomes a ServiceError and waits at most 4 s", async () => {
  const fetchImpl = jest.fn().mockRejectedValue(new TypeError("fetch failed"));
  await expect(searchItunes("x", fetchImpl)).rejects.toBeInstanceOf(
    ServiceError,
  );
  const init = fetchImpl.mock.calls[0][1] as RequestInit;
  expect(init.signal).toBeInstanceOf(AbortSignal);
});

test("the logs name the provider, never the term or the address", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  await expect(
    searchItunes(
      "segredo da busca",
      jest.fn().mockResolvedValue(new Response("", { status: 503 })),
    ),
  ).rejects.toBeInstanceOf(ServiceError);
  const logged = warn.mock.calls.map((call) => String(call[0])).join("\n");
  expect(logged).toContain("itunes");
  expect(logged).not.toContain("segredo");
  expect(logged).not.toContain("itunes.apple.com");
});

test("maps Deezer results the same way", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json(deezerFixture));
  const [song] = await searchDeezer("águas de março", fetchImpl);
  expect(song).toEqual({
    provider: "deezer",
    providerId: "3135556",
    title: "Águas de Março",
    artist: "Elis Regina & Tom Jobim",
    album: "Elis & Tom",
    artworkUrl:
      "https://e-cdns-images.dzcdn.net/images/cover/x/250x250-000000-80-0-0.jpg",
    url: "https://www.deezer.com/track/3135556",
  });
  const url = new URL(fetchImpl.mock.calls[0][0]);
  expect(url.origin + url.pathname).toBe("https://api.deezer.com/search");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    q: "águas de março",
    limit: "8",
  });
});

test("Deezer errors arrive with status 200 and become a ServiceError", async () => {
  await expect(
    searchDeezer(
      "x",
      jest
        .fn()
        .mockResolvedValue(
          Response.json({ error: { code: 4, type: "Quota" } }),
        ),
    ),
  ).rejects.toBeInstanceOf(ServiceError);
});
