import database from "infra/database";
import { createMoment, deleteMoment } from "models/moment";
import { listShelfPhotos } from "models/shelf-photos";
import orchestrator from "tests/orchestrator";

let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

async function photo(ownerId: string): Promise<string> {
  const result = await database.query({
    text: `INSERT INTO media (owner_id, purpose, status, content_type,
                              size_bytes, width, height, placeholder)
           VALUES ($1, 'moment', 'ready', 'image/jpeg', 1000, 4000, 3000,
                   'data:image/webp;base64,AAAA')
           RETURNING id`,
    values: [ownerId],
  });
  return result.rows[0].id;
}

const NOW = new Date("2026-12-10T15:00:00Z");
const at = (day: number) =>
  new Date(`2026-12-${String(day).padStart(2, "0")}T15:00:00Z`);

test("lists only the viewer's photos, newest moment first, then by position", async () => {
  const [a1, a2, a3, b1] = [
    await photo(ana.id),
    await photo(ana.id),
    await photo(ana.id),
    await photo(bia.id),
  ];
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Antigo.",
      media: [{ id: a1 }],
      occurredAt: at(3),
    },
    NOW,
  );
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Novo.",
      media: [{ id: a3 }, { id: a2 }],
      occurredAt: at(5),
    },
    NOW,
  );
  await createMoment(
    bia,
    { kind: "thought", body: "Dela.", media: [{ id: b1 }], occurredAt: at(6) },
    NOW,
  );
  // A bia compartilha com todo o Quintal: a ana PODE ler esse momento, e
  // mesmo assim ele não entra na estante dela (`m.author_id = $1`).
  await database.query(
    `INSERT INTO moment_grants (moment_id, target)
     SELECT id, 'quintal' FROM moments WHERE author_id = $1`,
    [bia.id],
  );
  const shelf = await listShelfPhotos(ana);
  expect(shelf.map((p) => p.mediaId)).toEqual([a3, a2, a1]);
  expect(shelf[0]).toEqual(
    expect.objectContaining({
      src: `/api/v1/media/${a3}/md`,
      fullSrc: `/api/v1/media/${a3}/lg`,
      width: 4000,
      height: 3000,
      body: "Novo.",
      place: null,
      occurredAt: at(5),
      occurredTz: expect.any(String),
      occurredPrecision: expect.any(String),
      momentId: expect.any(String),
    }),
  );
  expect((await listShelfPhotos(bia)).map((p) => p.mediaId)).toEqual([b1]);
});

test("photos of one moment stay together; same-minute moments do not interleave", async () => {
  const ids = [];
  for (let i = 0; i < 4; i++) ids.push(await photo(ana.id));
  const first = await createMoment(
    ana,
    {
      kind: "thought",
      body: "Um.",
      media: [{ id: ids[0] }, { id: ids[1] }],
      occurredAt: at(4),
    },
    NOW,
  );
  const second = await createMoment(
    ana,
    {
      kind: "thought",
      body: "Dois.",
      media: [{ id: ids[2] }, { id: ids[3] }],
      occurredAt: at(4),
    },
    NOW,
  );
  const [high, low] = first.id > second.id ? [first, second] : [second, first];
  const byMoment = { [first.id]: ids.slice(0, 2), [second.id]: ids.slice(2) };
  expect((await listShelfPhotos(ana)).map((p) => p.mediaId)).toEqual([
    ...byMoment[high.id],
    ...byMoment[low.id],
  ]);
});

test("a deleted moment drops its photos from the shelf", async () => {
  const id = await photo(ana.id);
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "Some.", media: [{ id }], occurredAt: at(3) },
    NOW,
  );
  await deleteMoment(ana, moment.id);
  expect(await listShelfPhotos(ana)).toEqual([]);
});

test("limit defaults to 24 and caps at 60", async () => {
  for (let i = 0; i < 61; i++) {
    const id = await photo(ana.id);
    await createMoment(
      ana,
      {
        kind: "thought",
        body: `n${i}`,
        media: [{ id }],
        occurredAt: new Date(Date.UTC(2026, 11, 1, 0, i)),
      },
      NOW,
    );
  }
  expect(await listShelfPhotos(ana)).toHaveLength(24);
  expect(await listShelfPhotos(ana, { limit: 1000 })).toHaveLength(60);
  expect(await listShelfPhotos(ana, { limit: 2 })).toHaveLength(2);
});
