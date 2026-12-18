import database from "infra/database";
import { RateLimitError, ServiceError, ValidationError } from "infra/errors";
import type { PlaceEntry } from "infra/places/photon";
import { searchPlaces } from "models/place";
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

const entry = (n: number, extra: Partial<PlaceEntry> = {}): PlaceEntry => ({
  osmType: "R",
  osmId: 1000 + n,
  precision: "city",
  name: `Cidade ${n}`,
  district: null,
  city: null,
  state: "Rio de Janeiro",
  countryCode: "BR",
  lat: -23.21965,
  lon: -44.71542,
  ...extra,
});

test("a search returns places with an id, stored once per OpenStreetMap object", async () => {
  const photon = jest.fn().mockResolvedValue([entry(1), entry(2)]);
  const found = await searchPlaces(ana, "  paraty ", "city", { photon });
  expect(photon).toHaveBeenCalledWith("paraty", "city");
  expect(found).toEqual([
    {
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      precision: "city",
      name: "Cidade 1",
      district: null,
      city: null,
      state: "Rio de Janeiro",
      countryCode: "BR",
    },
    expect.objectContaining({ name: "Cidade 2" }),
  ]);
  // O mesmo objeto numa busca de outra pessoa: a mesma linha, atualizada.
  const again = await searchPlaces(bia, "outro termo", "city", {
    photon: jest.fn().mockResolvedValue([entry(1, { name: "Novo" })]),
  });
  expect(again[0].id).toBe(found[0].id);
  expect(again[0].name).toBe("Novo");
  const rows = await database.query(
    "SELECT osm_type, osm_id, lat::text, lon::text FROM places ORDER BY osm_id",
  );
  expect(rows.rows).toEqual([
    { osm_type: "R", osm_id: "1001", lat: "-23.21965", lon: "-44.71542" },
    { osm_type: "R", osm_id: "1002", lat: "-23.21965", lon: "-44.71542" },
  ]);
});

test("no result and no row carries anything about who searched", async () => {
  const photon = jest.fn().mockResolvedValue([entry(3)]);
  const [place] = await searchPlaces(ana, "quem buscou", "city", { photon });
  expect(Object.keys(place).sort()).toEqual(
    [
      "city",
      "countryCode",
      "district",
      "id",
      "name",
      "precision",
      "state",
    ].sort(),
  );
  const row = await database.query("SELECT * FROM places WHERE id = $1", [
    place.id,
  ]);
  const dump = JSON.stringify(row.rows[0]);
  for (const secret of [ana.id, ana.email, "quem buscou"]) {
    expect(dump).not.toContain(secret);
  }
});

test("under 2 characters is an empty list and the provider is not called; over 100 is a ValidationError", async () => {
  const photon = jest.fn();
  for (const q of ["", " ", "a", " a "]) {
    await expect(searchPlaces(ana, q, "city", { photon })).resolves.toEqual([]);
  }
  for (const q of ["x".repeat(101), 42, undefined]) {
    await expect(
      searchPlaces(ana, q as string, "city", { photon }),
    ).rejects.toBeInstanceOf(ValidationError);
  }
  await expect(
    searchPlaces(ana, "ok", "rua" as "city", { photon }),
  ).rejects.toBeInstanceOf(ValidationError);
  expect(photon).not.toHaveBeenCalled();
});

test("the same search twice within 10 minutes calls the provider once; another precision is another search", async () => {
  const photon = jest.fn().mockResolvedValue([entry(4)]);
  const t0 = 1_000_000;
  const first = await searchPlaces(ana, "Cache", "city", { photon, now: t0 });
  await searchPlaces(bia, "cache ", "city", { photon, now: t0 + 9 * 60_000 });
  expect(photon).toHaveBeenCalledTimes(1);
  await searchPlaces(ana, "cache", "district", { photon, now: t0 + 1000 });
  expect(photon).toHaveBeenCalledTimes(2);
  await searchPlaces(ana, "cache", "city", { photon, now: t0 + 11 * 60_000 });
  expect(photon).toHaveBeenCalledTimes(3);
  expect(first[0].name).toBe("Cidade 4");
});

test("the 31st search in a minute is a RateLimitError, and the provider is not called", async () => {
  const caio = await orchestrator.createUser({ email: "caio@quintal.local" });
  const photon = jest.fn().mockResolvedValue([]);
  for (let i = 0; i < 30; i++) {
    await searchPlaces(caio, `termo ${i}`, "city", { photon });
  }
  expect(photon).toHaveBeenCalledTimes(30);
  await expect(
    searchPlaces(caio, "termo 31", "city", { photon }),
  ).rejects.toBeInstanceOf(RateLimitError);
  expect(photon).toHaveBeenCalledTimes(30);
  // O limite é por pessoa: a Ana não sentiu.
  await expect(
    searchPlaces(ana, "termo da ana", "city", { photon }),
  ).resolves.toEqual([]);
});

test("a provider that is down explains it, and the log never has the term", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const photon = jest.fn().mockRejectedValue(new ServiceError());
  const error = await searchPlaces(ana, "termo secreto", "city", {
    photon,
  }).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ServiceError);
  expect((error as ServiceError).message).toBe(
    "A busca de lugares está indisponível agora.",
  );
  expect(warn.mock.calls.flat().join(" ")).not.toContain("termo secreto");
  warn.mockRestore();
});
