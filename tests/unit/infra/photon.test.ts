import { ServiceError } from "infra/errors";
import { searchPhoton } from "infra/places/photon";
import city from "tests/fixtures/photon/city.json";
import district from "tests/fixtures/photon/district.json";
import point from "tests/fixtures/photon/point.json";
import cafe from "tests/fixtures/photon/housenumber-cafe.json";

beforeEach(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

const fake = (body: unknown) =>
  jest.fn().mockResolvedValue(Response.json(body));
const urlOf = (fetchImpl: jest.Mock) => new URL(fetchImpl.mock.calls[0][0]);

type Feature = { properties: Record<string, unknown>; geometry: unknown };
const withProps = (
  fixture: { features: Feature[] },
  index: number,
  props: object,
) => ({
  features: [
    {
      ...fixture.features[index],
      properties: { ...fixture.features[index].properties, ...props },
    },
  ],
});

test("city asks for layer=city, lang=default and limit=12, and returns at most 8", async () => {
  const fetchImpl = fake(city);
  const found = await searchPhoton("Paraty", "city", fetchImpl);
  const url = urlOf(fetchImpl);
  expect(url.origin + url.pathname).toBe("https://photon.komoot.io/api/");
  expect(url.searchParams.getAll("layer")).toEqual(["city"]);
  expect(url.searchParams.get("lang")).toBe("default");
  expect(url.searchParams.get("limit")).toBe("12");
  expect(url.searchParams.get("q")).toBe("Paraty");
  expect(fetchImpl.mock.calls[0][1].headers["user-agent"]).toBe(
    "Quintal/0.1 (diario pessoal)",
  );
  expect(found).toHaveLength(8);
  expect(found[0]).toEqual({
    osmType: "R",
    osmId: 1277591,
    precision: "city",
    name: "Paraty",
    district: null,
    city: null,
    state: "Rio de Janeiro",
    countryCode: "BR",
    lat: -23.21965,
    lon: -44.71542,
  });
});

test("district asks for layer=district and layer=locality; the city comes from the result", async () => {
  const fetchImpl = fake(district);
  const found = await searchPhoton("Lapa", "district", fetchImpl);
  expect(urlOf(fetchImpl).searchParams.getAll("layer")).toEqual([
    "district",
    "locality",
  ]);
  expect(found[0]).toMatchObject({
    precision: "district",
    name: "Lapa",
    city: "Rio de Janeiro",
    district: null,
  });
});

test("point asks for no layer and drops what is not a named place", async () => {
  const fetchImpl = fake(point);
  const found = await searchPhoton("Paraty", "point", fetchImpl);
  expect(urlOf(fetchImpl).searchParams.getAll("layer")).toEqual([]);
  const keys = found.map((p) => p.osmId);
  // Fora: osm_key place (Paraty município) e boundary.
  expect(keys).not.toContain(1277591);
  expect(keys).not.toContain(14602147);
  // Ficam: lugares com nome, também o que tem número de casa (a loja 2950).
  expect(keys).toEqual(
    expect.arrayContaining([6701850285, 3714099577, 14349999705]),
  );
  for (const place of found) expect(place.precision).toBe("point");
});

test("point keeps a named place with a housenumber; drops no name, or a place, highway or unnamed building", async () => {
  const run = async (body: unknown) =>
    (await searchPhoton("café", "point", fake(body))).length;
  expect(await run(cafe)).toBe(1); // nomeado, housenumber 365
  expect(
    await run(withProps(cafe, 0, { housenumber: "10", name: undefined })),
  ).toBe(0); // endereço sem nome
  expect(
    await run(withProps(cafe, 0, { housenumber: undefined, name: undefined })),
  ).toBe(0);
  expect(
    await run(
      withProps(cafe, 0, { housenumber: undefined, osm_key: "highway" }),
    ),
  ).toBe(0);
  expect(
    await run(withProps(cafe, 0, { housenumber: undefined, osm_key: "place" })),
  ).toBe(0);
  expect(
    await run(
      withProps(cafe, 0, {
        housenumber: undefined,
        osm_key: "building",
        name: "  ",
      }),
    ),
  ).toBe(0);
});

test("names and places come out in NFC", async () => {
  const nfd = "São Paulo"; // a + til combinante
  const body = withProps(city, 0, { name: nfd, state: "São Paulo" });
  const [place] = await searchPhoton("sao", "city", fake(body));
  expect(place.name).toBe("São Paulo");
  expect(place.name).toBe(place.name.normalize("NFC"));
  expect(place.state).toBe("São Paulo");
});

test("a provider that is down is a ServiceError, logged with provider and reason only", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const fetchImpl = jest.fn().mockRejectedValue(new Error("boom"));
  await expect(
    searchPhoton("segredo", "city", fetchImpl),
  ).rejects.toBeInstanceOf(ServiceError);
  const logged = warn.mock.calls.map((c) => c.join(" ")).join("\n");
  expect(logged).toContain("photon");
  expect(logged).toContain("network");
  expect(logged).not.toContain("segredo");
});

test("a body that is not a feature collection is a ServiceError", async () => {
  await expect(
    searchPhoton("x", "city", fake({ nope: 1 })),
  ).rejects.toBeInstanceOf(ServiceError);
});
