import { parseSongSnapshot, searchSongs } from "models/music";
import { consumeRateLimit } from "models/rate-limit";
import { RateLimitError, ServiceError, ValidationError } from "infra/errors";

jest.mock("models/rate-limit", () => ({ consumeRateLimit: jest.fn() }));
const viewer = {
  id: "u1",
  email: "ana@quintal.local",
  name: "Ana",
  role: "member" as const,
};
const song = {
  provider: "deezer",
  providerId: "1",
  title: "Trem das Cores",
  artist: "Caetano Veloso",
  album: null,
  artworkUrl: null,
  url: null,
} as const;

beforeEach(() => {
  jest.mocked(consumeRateLimit).mockReset();
});

test("falls back to Deezer when iTunes is down", async () => {
  const itunes = jest.fn().mockRejectedValue(new ServiceError());
  const deezer = jest.fn().mockResolvedValue([song]);
  await expect(
    searchSongs(viewer, "trem das cores", { itunes, deezer }),
  ).resolves.toEqual([song]);
});

test("explains what to do when both are down", async () => {
  const down = jest.fn().mockRejectedValue(new ServiceError());
  await expect(
    searchSongs(viewer, "x", { itunes: down, deezer: down }),
  ).rejects.toThrow(
    "A busca de músicas está indisponível agora. Você pode escrever o nome da música à mão.",
  );
});

test("only accepts safe snapshots", () => {
  expect(parseSongSnapshot("")).toBeNull();
  expect(
    parseSongSnapshot({ ...song, previewUrl: "https://audio/x.m4a" }),
  ).toEqual(song);
  expect(() =>
    parseSongSnapshot({ ...song, url: "javascript:alert(1)" }),
  ).toThrow("Música inválida.");
  expect(() =>
    parseSongSnapshot({ ...song, artworkUrl: "https://evil.example/x.jpg" }),
  ).toThrow("Música inválida.");
  expect(() => parseSongSnapshot({ ...song, title: "" })).toThrow(
    "Música inválida.",
  );
});

test("the term has 1 to 100 characters and is checked before the limit", async () => {
  const itunes = jest.fn().mockResolvedValue([]);
  for (const q of ["", "   ", "x".repeat(101), 42, undefined]) {
    await expect(
      searchSongs(viewer, q as string, { itunes }),
    ).rejects.toBeInstanceOf(ValidationError);
  }
  expect(consumeRateLimit).not.toHaveBeenCalled();
  expect(itunes).not.toHaveBeenCalled();
});

test("each search counts against music:<id>, 30 per minute", async () => {
  const itunes = jest.fn().mockResolvedValue([song]);
  await searchSongs(viewer, "  trem  ", { itunes });
  expect(consumeRateLimit).toHaveBeenCalledWith("music:u1", {
    windowSeconds: 60,
    max: 30,
  });
  expect(itunes).toHaveBeenCalledWith("trem");
});

test("over the limit, no provider is called", async () => {
  jest.mocked(consumeRateLimit).mockRejectedValue(new RateLimitError());
  const itunes = jest.fn();
  await expect(searchSongs(viewer, "x", { itunes })).rejects.toBeInstanceOf(
    RateLimitError,
  );
  expect(itunes).not.toHaveBeenCalled();
});

test("other provider errors are not hidden behind the fallback", async () => {
  const itunes = jest.fn().mockRejectedValue(new Error("bug"));
  const deezer = jest.fn();
  await expect(searchSongs(viewer, "x", { itunes, deezer })).rejects.toThrow(
    "bug",
  );
  expect(deezer).not.toHaveBeenCalled();
});

test("results with addresses outside the allowlist lose them; invalid ones are dropped", async () => {
  const itunes = jest.fn().mockResolvedValue([
    { ...song, provider: "itunes", artworkUrl: "http://x.mzstatic.com/a.jpg" },
    { ...song, provider: "itunes", url: "https://itunes.apple.com/x" },
    { ...song, provider: "itunes", title: "" },
  ]);
  await expect(searchSongs(viewer, "x", { itunes })).resolves.toEqual([
    { ...song, provider: "itunes" },
    { ...song, provider: "itunes" },
  ]);
});

test("a safe snapshot keeps its allowed addresses", () => {
  const full = {
    provider: "itunes",
    providerId: "1440833098",
    title: "Águas de Março",
    artist: "Elis Regina & Tom Jobim",
    album: "Elis & Tom",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/x/300x300bb.jpg",
    url: "https://music.apple.com/br/album/x?i=1",
  };
  expect(parseSongSnapshot(full)).toEqual(full);
  for (const url of [
    "https://www.deezer.com/track/1",
    "https://deezer.com/track/1",
    "https://open.spotify.com/track/1",
    "https://music.youtube.com/watch?v=1",
    "https://www.youtube.com/watch?v=1",
    "https://youtu.be/1",
  ]) {
    expect(parseSongSnapshot({ ...song, url })?.url).toBe(url);
  }
  expect(
    parseSongSnapshot({
      ...song,
      artworkUrl: "https://e-cdns-images.dzcdn.net/images/cover/x.jpg",
    })?.artworkUrl,
  ).toBe("https://e-cdns-images.dzcdn.net/images/cover/x.jpg");
});

test("refuses lookalike hosts, other schemes and odd shapes", () => {
  const bad: unknown[] = [
    { ...song, url: "http://music.apple.com/x" },
    { ...song, url: "https://music.apple.com.evil.example/x" },
    { ...song, url: "https://user@open.spotify.com/x" },
    { ...song, url: "https://open.spotify.com:8443/x" },
    { ...song, artworkUrl: "https://mzstatic.com.evil.example/x.jpg" },
    { ...song, artworkUrl: "https://evilmzstatic.com/x.jpg" },
    { ...song, provider: "spotify" },
    { ...song, artist: "x".repeat(201) },
    { ...song, title: 7 },
    { ...song, album: "x".repeat(201) },
    { ...song, providerId: 1 },
    "Águas de Março",
    [song],
    42,
  ];
  for (const value of bad) {
    expect(() => parseSongSnapshot(value)).toThrow("Música inválida.");
  }
  expect(parseSongSnapshot(null)).toBeNull();
  expect(parseSongSnapshot(undefined)).toBeNull();
});

test("a manual song trims its text", () => {
  expect(
    parseSongSnapshot({
      provider: "manual",
      providerId: null,
      title: "  Trem das Cores ",
      artist: " Caetano Veloso",
      album: null,
      artworkUrl: null,
      url: null,
    }),
  ).toEqual({ ...song, provider: "manual", providerId: null });
});
