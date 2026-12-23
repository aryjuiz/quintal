import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import type { PlaceEntry } from "infra/places/photon";
import { placeLabel, type PlacePrecision } from "lib/place";
import { setAudience } from "models/audience";
import {
  createMoment,
  findMomentForViewer,
  listDiary,
  updateMoment,
} from "models/moment";
import { searchPlaces } from "models/place";
import { momentEditFromForm } from "models/moment-form";
import { searchMoments } from "models/search";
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

const entry = (
  precision: PlacePrecision,
  extra: Partial<PlaceEntry> = {},
): PlaceEntry => ({
  osmType: "N",
  osmId: 77,
  precision,
  name: "Café Girondino",
  district: "Centro",
  city: "Belo Horizonte",
  state: "Minas Gerais",
  countryCode: "BR",
  lat: -19.92083,
  lon: -43.93778,
  ...extra,
});

async function pick(
  viewer: Viewer,
  precision: PlacePrecision,
  extra: Partial<PlaceEntry> = {},
) {
  const [place] = await searchPlaces(
    viewer,
    `termo ${Math.random()}`,
    precision,
    {
      photon: jest.fn().mockResolvedValue([entry(precision, extra)]),
    },
  );
  return place;
}

const write = (extra: Record<string, unknown> = {}) =>
  createMoment(ana, { kind: "thought", body: "Tarde boa.", ...extra }, NOW);

test("a moment with a place reads back with the place label and the chosen precision", async () => {
  const place = await pick(ana, "point");
  const moment = await write({ place: { placeId: place.id } });
  expect(moment.place).toEqual(place);
  expect(placeLabel(moment.place!)).toBe("Café Girondino, Belo Horizonte");
  const found = await findMomentForViewer(ana, moment.id);
  expect(found.place).toEqual(place);
});

test("a moment without place has place null", async () => {
  expect((await write()).place).toBeNull();
});

test("the precision is copied at save time: a later search by someone else does not change the moment", async () => {
  const place = await pick(ana, "point");
  const moment = await write({ place: { placeId: place.id } });
  // Bia busca o mesmo objeto como cidade: a linha do catálogo muda.
  await pick(bia, "city");
  const row = await database.query(
    "SELECT precision FROM places WHERE id = $1",
    [place.id],
  );
  expect(row.rows[0].precision).toBe("city");
  const found = await findMomentForViewer(ana, moment.id);
  expect(found.place?.precision).toBe("point");
  expect(placeLabel(found.place!)).toBe("Café Girondino, Belo Horizonte");
});

test("an unknown or malformed place is rejected", async () => {
  const unknown = "00000000-0000-4000-8000-000000000000";
  const error = await write({ place: { placeId: unknown } }).catch((e) => e);
  expect(error).toBeInstanceOf(ValidationError);
  expect(error.message).toBe("Lugar inválido.");
  for (const bad of [{ placeId: "nope" }, { placeId: 3 }, "x", []]) {
    await expect(write({ place: bad })).rejects.toThrow("Lugar inválido.");
  }
});

test("editing keeps the place when absent, changes it, and removes it with null", async () => {
  const first = await pick(ana, "city", { osmId: 1, name: "Paraty" });
  const second = await pick(ana, "district", { osmId: 2, name: "Lapa" });
  const moment = await write({ place: { placeId: first.id } });

  const kept = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Mudei só o texto." },
    NOW,
  );
  expect(kept.place).toEqual(first);

  const changed = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Mudei.", place: { placeId: second.id } },
    NOW,
  );
  expect(changed.place).toEqual(second);
  expect(changed.place?.precision).toBe("district");

  const removed = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Sem lugar.", place: null },
    NOW,
  );
  expect(removed.place).toBeNull();
  const row = await database.query(
    "SELECT place_id, place_precision FROM moments WHERE id = $1",
    [moment.id],
  );
  expect(row.rows[0]).toEqual({ place_id: null, place_precision: null });
});

test("the database refuses a place id without precision and the other way around", async () => {
  const place = await pick(ana, "city");
  const moment = await write();
  await expect(
    database.query("UPDATE moments SET place_id = $2 WHERE id = $1", [
      moment.id,
      place.id,
    ]),
  ).rejects.toThrow();
  await expect(
    database.query(
      "UPDATE moments SET place_precision = 'city' WHERE id = $1",
      [moment.id],
    ),
  ).rejects.toThrow();
});

test("someone who cannot see the moment gets 404 and no place, in the diary, in search and by id", async () => {
  const place = await pick(ana, "point");
  const moment = await write({ place: { placeId: place.id } });
  await expect(findMomentForViewer(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  const page = await listDiary(bia, { limit: 10 });
  expect(page.items.some((m) => m.id === moment.id)).toBe(false);
  expect(await searchMoments(bia, "Tarde")).toEqual([]);

  // Com a plateia "quintal", quem pode ler vê o lugar do momento.
  await database.withTransaction((client) =>
    setAudience(client, ana, moment.id, "quintal"),
  );
  const seen = await findMomentForViewer(bia, moment.id);
  expect(seen.place).toEqual(place);
});

test("someone else cannot edit the place of a moment", async () => {
  const place = await pick(ana, "city");
  const moment = await write();
  await expect(
    updateMoment(
      bia,
      moment.id,
      { kind: "thought", body: "x", place: { placeId: place.id } },
      NOW,
    ),
  ).rejects.toBeInstanceOf(NotFoundError);
});

test("diary and search keep working with places", async () => {
  const place = await pick(ana, "city", { name: "Paraty", city: null });
  await write({ place: { placeId: place.id } });
  const page = await listDiary(ana, { limit: 10 });
  expect(page.items[0].place?.name).toBe("Paraty");
  const hits = await searchMoments(ana, "Tarde");
  expect(hits[0].place?.name).toBe("Paraty");
});

test("editing with the same place id keeps the saved precision, by model and by form", async () => {
  const place = await pick(ana, "point");
  const moment = await write({ place: { placeId: place.id } });
  // Outra pessoa busca o mesmo objeto como cidade: o catálogo muda.
  await pick(bia, "city");

  const byModel = await updateMoment(
    ana,
    moment.id,
    { kind: "thought", body: "Texto novo.", place: { placeId: place.id } },
    NOW,
  );
  expect(byModel.place?.precision).toBe("point");

  const form = new FormData();
  form.set("body", "Outro texto.");
  form.set("kind", "thought");
  form.set("place", JSON.stringify({ placeId: place.id }));
  const byForm = await updateMoment(
    ana,
    moment.id,
    momentEditFromForm(form),
    NOW,
  );
  expect(byForm.place?.precision).toBe("point");
  const row = await database.query(
    "SELECT place_precision FROM moments WHERE id = $1",
    [moment.id],
  );
  expect(row.rows[0].place_precision).toBe("point");
});

async function readyPhoto(ownerId: string): Promise<string> {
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

test("a moment with a photo and a place round-trips, survives a text edit, and stays hidden from others", async () => {
  const place = await pick(ana, "point");
  const photoId = await readyPhoto(ana.id);
  const moment = await write({
    place: { placeId: place.id },
    media: [{ id: photoId, alt: "Mesa do café" }],
  });
  expect(moment.place).toEqual(place);
  expect(moment.media).toEqual([
    expect.objectContaining({ id: photoId, alt: "Mesa do café" }),
  ]);
  const found = await findMomentForViewer(ana, moment.id);
  expect(found.place).toEqual(place);
  expect(found.media.map((m) => m.id)).toEqual([photoId]);

  // Outra pessoa muda a precisão no catálogo; a edição só do texto não mexe.
  await pick(bia, "city");
  const form = new FormData();
  form.set("body", "Só o texto mudou.");
  form.set("kind", "thought");
  form.set("place", JSON.stringify({ placeId: place.id }));
  form.set("media", JSON.stringify([{ id: photoId, alt: "Mesa do café" }]));
  const edited = await updateMoment(
    ana,
    moment.id,
    momentEditFromForm(form),
    NOW,
  );
  expect(edited.body).toBe("Só o texto mudou.");
  expect(edited.place?.precision).toBe("point");
  expect(edited.place?.id).toBe(place.id);
  expect(edited.media.map((m) => m.id)).toEqual([photoId]);
  const row = await database.query(
    "SELECT place_precision FROM moments WHERE id = $1",
    [moment.id],
  );
  expect(row.rows[0].place_precision).toBe("point");

  await expect(findMomentForViewer(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  expect((await listDiary(bia, { limit: 10 })).items).toEqual([]);
});
