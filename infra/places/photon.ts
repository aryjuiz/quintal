import {
  fetchProviderJson,
  providerFailure,
  text,
} from "infra/providers/fetch-json";
import { placeDetail, type PlacePrecision } from "lib/place";

/** Um lugar como o Photon (OpenStreetMap) o descreve, já limpo. */
export type PlaceEntry = {
  osmType: "N" | "W" | "R";
  osmId: number;
  precision: PlacePrecision;
  name: string;
  district: string | null;
  city: string | null;
  state: string | null;
  countryCode: string | null;
  lat: number;
  lon: number;
};

type Feature = {
  properties?: Record<string, unknown>;
  geometry?: { coordinates?: unknown };
};

const FETCHED = 12;
const RESULTS_MAX = 8;
const NAME_MAX = 200;
const OSM_TYPES = new Set(["N", "W", "R"]);

/** Camadas do Photon por precisão; o ponto não tem camada (é tudo o que sobra). */
const LAYERS: Record<PlacePrecision, string[]> = {
  city: ["city"],
  district: ["district", "locality"],
  point: [],
};

/** Um texto aparado em NFC (o OpenStreetMap às vezes manda acentos decompostos). */
const clean = (value: unknown): string | null => {
  const found = text(value)?.normalize("NFC").trim();
  return found && found.length <= NAME_MAX ? found : null;
};

/**
 * Um ponto é um lugar com nome (o endereço sem nome já cai por falta de
 * `name`): fora o que é divisão do mapa (`place`, `boundary`) e o que é rua.
 * Um lugar com nome e número de casa fica.
 */
function isNamedPoint(props: Record<string, unknown>): boolean {
  return !["place", "highway", "boundary"].includes(String(props.osm_key));
}

function toEntry(
  feature: Feature,
  precision: PlacePrecision,
): PlaceEntry | null {
  const props = feature.properties ?? {};
  const name = clean(props.name);
  const osmType = props.osm_type;
  const osmId = props.osm_id;
  const [lon, lat] = Array.isArray(feature.geometry?.coordinates)
    ? (feature.geometry.coordinates as unknown[])
    : [];
  if (name === null || typeof osmType !== "string" || !OSM_TYPES.has(osmType)) {
    return null;
  }
  if (typeof osmId !== "number" || !Number.isSafeInteger(osmId) || osmId <= 0) {
    return null;
  }
  if (typeof lat !== "number" || typeof lon !== "number") return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  if (precision === "point" && !isNamedPoint(props)) return null;

  const country = text(props.countrycode)?.toUpperCase() ?? null;
  return {
    osmType: osmType as PlaceEntry["osmType"],
    osmId,
    precision,
    name,
    // Num bairro ou cidade, o próprio nome já é o nível: a cidade vem de fora.
    district: precision === "point" ? clean(props.district) : null,
    city: clean(props.city),
    state: clean(props.state),
    countryCode:
      country !== null && /^[A-Z]{2}$/.test(country) ? country : null,
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
  };
}

/**
 * Busca lugares no Photon (sem chave), na precisão pedida: busca 12, tira o
 * que não serve e devolve até 8. Não repete o mesmo objeto do mapa nem dois
 * objetos que a lista mostraria iguais (mesmo nome e mesmo detalhe).
 *
 * `lang=default` dá o nome local, em português no Brasil. O Photon público só
 * aceita default, de, en e fr: `lang=pt` responde 400.
 */
export async function searchPhoton(
  term: string,
  precision: PlacePrecision,
  fetchImpl: typeof fetch = fetch,
): Promise<PlaceEntry[]> {
  const url = new URL("https://photon.komoot.io/api/");
  const params = new URLSearchParams({
    q: term,
    lang: "default",
    limit: String(FETCHED),
  });
  for (const layer of LAYERS[precision]) params.append("layer", layer);
  url.search = params.toString();

  const body = (await fetchProviderJson("photon", url, fetchImpl)) as {
    features?: unknown;
  } | null;
  if (!Array.isArray(body?.features)) throw providerFailure("photon", "shape");

  const seen = new Set<string>();
  const entries: PlaceEntry[] = [];
  for (const feature of body.features as Feature[]) {
    const entry = toEntry(feature, precision);
    if (entry === null) continue;
    const id = `${entry.osmType}${entry.osmId}`;
    const label = `${entry.name}\n${placeDetail(entry)}`;
    if (seen.has(id) || seen.has(label)) continue;
    seen.add(id).add(label);
    entries.push(entry);
  }
  return entries.slice(0, RESULTS_MAX);
}
