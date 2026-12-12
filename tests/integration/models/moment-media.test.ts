import database from "infra/database";
import { ValidationError } from "infra/errors";
import {
  createMoment,
  deleteMoment,
  findMomentForViewer,
  listDiary,
  updateMoment,
} from "models/moment";
import { momentInputFromForm } from "models/moment-form";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T15:00:00Z");
let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

async function photo(
  ownerId: string,
  status: "ready" | "pending" = "ready",
): Promise<string> {
  const ready = status === "ready";
  const result = await database.query({
    text: `INSERT INTO media (owner_id, purpose, status, content_type,
                              size_bytes, width, height, placeholder)
           VALUES ($1, 'moment', $2, 'image/jpeg', 1000, $3, $4, $5)
           RETURNING id`,
    values: [
      ownerId,
      status,
      ready ? 4000 : null,
      ready ? 3000 : null,
      ready ? "data:image/webp;base64,AAAA" : null,
    ],
  });
  return result.rows[0].id;
}

const make = (media?: { id: string; alt?: string | null }[]) =>
  createMoment(ana, { kind: "thought", body: "Dia de praia.", media }, NOW);

test("creates with photos in the order sent, with alt", async () => {
  const a = await photo(ana.id);
  const b = await photo(ana.id);
  const moment = await make([{ id: b, alt: "  Mar calmo  " }, { id: a }]);
  expect(moment.media).toEqual([
    {
      id: b,
      width: 4000,
      height: 3000,
      placeholder: "data:image/webp;base64,AAAA",
      alt: "Mar calmo",
    },
    expect.objectContaining({ id: a, alt: null }),
  ]);
  const found = await findMomentForViewer(ana, moment.id);
  expect(found.media.map((m) => m.id)).toEqual([b, a]);
  expect((await listDiary(ana)).items[0].media.map((m) => m.id)).toEqual([
    b,
    a,
  ]);
});

test("a moment without photos has an empty media array", async () => {
  expect((await make()).media).toEqual([]);
});

test("blank alt becomes null", async () => {
  const a = await photo(ana.id);
  expect((await make([{ id: a, alt: "   " }])).media[0].alt).toBeNull();
});

test("five photos is too many", async () => {
  const ids = await Promise.all([1, 2, 3, 4, 5].map(() => photo(ana.id)));
  await expect(make(ids.map((id) => ({ id })))).rejects.toMatchObject({
    message: "Cabem até 4 fotos num momento.",
  });
});

test("alt over 500 characters is rejected", async () => {
  const a = await photo(ana.id);
  await expect(make([{ id: a, alt: "a".repeat(501) }])).rejects.toBeInstanceOf(
    ValidationError,
  );
  const ok = await make([{ id: a, alt: "é".repeat(500) }]);
  expect(ok.media[0].alt).toHaveLength(500);
});

test("another person's, pending, taken or malformed photos are all the same error", async () => {
  const theirs = await photo(bia.id);
  const pending = await photo(ana.id, "pending");
  const used = await photo(ana.id);
  await make([{ id: used }]);
  const absent = "00000000-0000-4000-8000-000000000000";
  for (const id of [theirs, pending, used, absent, "nao-e-uuid"]) {
    await expect(make([{ id }])).rejects.toMatchObject({
      name: "ValidationError",
      message: "Foto inválida.",
    });
  }
  const mine = await photo(ana.id);
  await expect(make([{ id: mine }, { id: mine }])).rejects.toMatchObject({
    message: "Foto inválida.",
  });
  // Nada ficou pela metade: o momento recusado não existiu.
  const count = await database.query(
    "SELECT count(*)::int AS n FROM moments WHERE author_id = $1",
    [ana.id],
  );
  expect(count.rows[0].n).toBe(1);
});

test("editing reorders, drops one and leaves it loose", async () => {
  const [a, b, c] = await Promise.all([1, 2, 3].map(() => photo(ana.id)));
  const moment = await make([{ id: a }, { id: b }, { id: c }]);
  const edited = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Dia de praia.", media: [{ id: c }, { id: a }] },
    NOW,
  );
  expect(edited.media.map((m) => m.id)).toEqual([c, a]);
  const loose = await database.query(
    "SELECT 1 FROM media WHERE id = $1 AND status = 'ready'",
    [b],
  );
  expect(loose.rowCount).toBe(1);
  // A foto solta pode ir para outro momento.
  const other = await make([{ id: b }]);
  expect(other.media.map((m) => m.id)).toEqual([b]);
});

test("editing without the media field keeps the photos; empty list clears", async () => {
  const a = await photo(ana.id);
  const moment = await make([{ id: a }]);
  const kept = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Mudei o texto." },
    NOW,
  );
  expect(kept.media.map((m) => m.id)).toEqual([a]);
  const cleared = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Mudei o texto.", media: [] },
    NOW,
  );
  expect(cleared.media).toEqual([]);
});

test("a failed edit changes nothing", async () => {
  const a = await photo(ana.id);
  const moment = await make([{ id: a }]);
  await expect(
    updateMoment(
      ana,
      moment.id,
      { kind: "thought", body: "x", media: [{ id: await photo(bia.id) }] },
      NOW,
    ),
  ).rejects.toMatchObject({ message: "Foto inválida." });
  expect(
    (await findMomentForViewer(ana, moment.id)).media.map((m) => m.id),
  ).toEqual([a]);
});

test("a deleted moment shows to no one", async () => {
  const a = await photo(ana.id);
  const moment = await make([{ id: a }]);
  await deleteMoment(ana, moment.id);
  expect((await listDiary(ana)).items).toEqual([]);
  await expect(findMomentForViewer(ana, moment.id)).rejects.toThrow();
  await expect(findMomentForViewer(bia, moment.id)).rejects.toThrow();
});

test("the form field media: absent keeps, [] clears, JSON passes", () => {
  const form = (media?: string) => {
    const data = new FormData();
    data.set("body", "oi");
    if (media !== undefined) data.set("media", media);
    return data;
  };
  expect(momentInputFromForm(form()).media).toBeUndefined();
  expect(momentInputFromForm(form("[]")).media).toEqual([]);
  expect(momentInputFromForm(form("")).media).toEqual([]);
  expect(momentInputFromForm(form('[{"id":"x","alt":"y"}]')).media).toEqual([
    { id: "x", alt: "y" },
  ]);
  expect(() => momentInputFromForm(form("{"))).toThrow(ValidationError);
  expect(() => momentInputFromForm(form('{"id":1}'))).toThrow(ValidationError);
});

test("a link to someone else's photo never shows its metadata", async () => {
  const theirs = await photo(bia.id);
  const moment = await make();
  await database.query(
    "INSERT INTO moment_media (moment_id, media_id, position) VALUES ($1, $2, 0)",
    [moment.id, theirs],
  );
  expect((await findMomentForViewer(ana, moment.id)).media).toEqual([]);
  expect((await listDiary(ana)).items[0].media).toEqual([]);
});
