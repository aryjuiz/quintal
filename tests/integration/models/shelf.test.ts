import { createMoment, deleteMoment, type SongSnapshot } from "models/moment";
import { listShelfDiscs } from "models/shelf";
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

const song = (n: number, extra: Partial<SongSnapshot> = {}): SongSnapshot => ({
  provider: "itunes",
  providerId: String(n),
  title: `Música ${n}`,
  artist: "Artista",
  album: null,
  artworkUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  url: null,
  ...extra,
});

const write = (viewer: Viewer, songSnapshot: SongSnapshot | null) =>
  createMoment(
    viewer,
    { kind: "thought", body: "Ouvindo.", song: songSnapshot },
    NOW,
  );

test("two entries with the same song make one disc, from the newest entry", async () => {
  await write(ana, song(1));
  const newer = await write(ana, song(1));
  const discs = await listShelfDiscs(ana);
  expect(discs).toEqual([
    {
      momentId: newer.id,
      title: "Música 1",
      artist: "Artista",
      artworkUrl: song(1).artworkUrl,
      addedAt: newer.createdAt,
    },
  ]);
});

test("discs come newest first; manual songs repeat by title and artist", async () => {
  const manual = (title: string) =>
    song(0, { provider: "manual", providerId: null, title });
  await write(ana, manual("Trem azul"));
  await write(ana, song(2));
  await write(ana, manual("TREM AZUL"));
  const discs = await listShelfDiscs(ana);
  expect(discs.map((disc) => disc.title)).toEqual(["TREM AZUL", "Música 2"]);
});

test("a song without a cover and an entry without a song stay off the shelf", async () => {
  await write(ana, song(3, { artworkUrl: null }));
  await write(ana, null);
  expect(await listShelfDiscs(ana)).toEqual([]);
});

test("a deleted entry leaves the shelf", async () => {
  const moment = await write(ana, song(4));
  await deleteMoment(ana, moment.id);
  expect(await listShelfDiscs(ana)).toEqual([]);
});

test("someone else never sees another person's discs", async () => {
  await write(ana, song(5));
  expect(await listShelfDiscs(ana)).toHaveLength(1);
  expect(await listShelfDiscs(bia)).toEqual([]);
});

test("the limit stays between 1 and 60, 24 by default", async () => {
  for (let n = 1; n <= 62; n += 1) await write(ana, song(n));
  expect(await listShelfDiscs(ana)).toHaveLength(24);
  expect(await listShelfDiscs(ana, { limit: 1000 })).toHaveLength(60);
  expect(await listShelfDiscs(ana, { limit: 0 })).toHaveLength(1);
  expect(await listShelfDiscs(ana, { limit: Number.NaN })).toHaveLength(24);
  const [newest] = await listShelfDiscs(ana, { limit: 1 });
  expect(newest.title).toBe("Música 62");
});
