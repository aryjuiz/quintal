import type { PoolClient } from "pg";
import database from "infra/database";
import { ServiceError, ValidationError } from "infra/errors";
import { searchPhoton, type PlaceEntry } from "infra/places/photon";
import { isPlacePrecision, type Place, type PlacePrecision } from "lib/place";
import { UUID, type PlaceInput } from "models/moment-data";
import { consumeRateLimit } from "models/rate-limit";
import type { Viewer } from "models/session";

// A busca de lugares (Photon) e o catálogo comum que ela preenche. O momento
// guarda depois só o id do lugar escolhido. O termo não vai para log nem para
// o banco; `places` não tem nada de quem buscou.

type Search = (
  term: string,
  precision: PlacePrecision,
) => Promise<PlaceEntry[]>;

const TERM_MIN = 2;
const TERM_MAX = 100;
const SEARCH_LIMIT = { windowSeconds: 60, max: 30 };
const CACHE_MS = 10 * 60_000;
const CACHE_MAX = 500;

/**
 * Resultados recentes por precisão e termo, comuns a todos, só na memória desta
 * instância (o mesmo risco aceito do cache de `taste-search`, a rever antes da
 * M3). O resultado em si não leva nada de quem buscou.
 */
const cache = new Map<string, { at: number; places: Place[] }>();

function cached(key: string, now: number): Place[] | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (now - hit.at > CACHE_MS) {
    cache.delete(key);
    return null;
  }
  return hit.places;
}

function remember(key: string, now: number, places: Place[]): void {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: now, places });
}

type Row = { osm_type: string; osm_id: string; place: Place };

/**
 * Guarda os lugares no catálogo comum (uma linha por objeto do mapa) e
 * atualiza o que já estava. Devolve na ordem recebida. O INSERT segue a chave
 * do mapa, para duas buscas ao mesmo tempo não travarem uma à outra.
 */
async function upsertPlaces(entries: PlaceEntry[]): Promise<Place[]> {
  if (entries.length === 0) return [];
  const sorted = [...entries].sort(
    (a, b) => a.osmType.localeCompare(b.osmType) || a.osmId - b.osmId,
  );
  const result = await database.query<Row>({
    text: `INSERT INTO places AS p (provider, osm_type, osm_id, precision, name,
             district, city, state, country_code, lat, lon)
           SELECT 'photon', * FROM unnest($1::text[], $2::bigint[], $3::text[],
             $4::text[], $5::text[], $6::text[], $7::text[], $8::text[],
             $9::numeric[], $10::numeric[])
           ON CONFLICT (osm_type, osm_id) DO UPDATE SET
             precision = EXCLUDED.precision, name = EXCLUDED.name,
             district = EXCLUDED.district, city = EXCLUDED.city,
             state = EXCLUDED.state, country_code = EXCLUDED.country_code,
             lat = EXCLUDED.lat, lon = EXCLUDED.lon, fetched_at = now()
           RETURNING p.osm_type, p.osm_id::text AS osm_id,
             jsonb_build_object('id', p.id, 'precision', p.precision,
               'name', p.name, 'district', p.district, 'city', p.city,
               'state', p.state, 'countryCode', p.country_code) AS place`,
    values: [
      sorted.map((e) => e.osmType),
      sorted.map((e) => e.osmId),
      sorted.map((e) => e.precision),
      sorted.map((e) => e.name),
      sorted.map((e) => e.district),
      sorted.map((e) => e.city),
      sorted.map((e) => e.state),
      sorted.map((e) => e.countryCode),
      sorted.map((e) => e.lat),
      sorted.map((e) => e.lon),
    ],
  });
  const byKey = new Map(
    result.rows.map((row) => [`${row.osm_type}${row.osm_id}`, row.place]),
  );
  return entries.flatMap((e) => byKey.get(`${e.osmType}${e.osmId}`) ?? []);
}

/**
 * Busca lugares para o momento: termo de 2 a 100 caracteres (menos de 2 é
 * uma lista vazia, sem chamar o provedor), 30 buscas por minuto por pessoa,
 * até 8 resultados, na precisão escolhida.
 */
export async function searchPlaces(
  viewer: Viewer,
  q: string,
  precision: PlacePrecision,
  deps: { photon?: Search; now?: number } = {},
): Promise<Place[]> {
  if (!isPlacePrecision(precision)) {
    throw new ValidationError({ message: "Escolha cidade, bairro ou ponto." });
  }
  if (typeof q !== "string") {
    throw new ValidationError({ message: "Escreva o nome do lugar." });
  }
  const term = q.normalize("NFC").trim();
  const length = Array.from(term).length;
  if (length > TERM_MAX) {
    throw new ValidationError({ message: "A busca passou de 100 caracteres." });
  }
  if (length < TERM_MIN) return [];
  await consumeRateLimit(`places:${viewer.id}`, SEARCH_LIMIT);

  const now = deps.now ?? Date.now();
  const key = `${precision}:${term.toLocaleLowerCase("pt-BR")}`;
  const hit = cached(key, now);
  if (hit) return hit;

  let entries: PlaceEntry[];
  try {
    entries = await (deps.photon ?? searchPhoton)(term, precision);
  } catch (error) {
    if (error instanceof ServiceError) {
      throw new ServiceError({
        message: "A busca de lugares está indisponível agora.",
      });
    }
    throw error;
  }
  const places = await upsertPlaces(entries);
  remember(key, now, places);
  return places;
}

/** O `{ placeId }` do formulário. Qualquer outra forma é "Lugar inválido.". */
export function parsePlaceInput(value: unknown): PlaceInput {
  const invalid = () => new ValidationError({ message: "Lugar inválido." });
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw invalid();
  }
  const placeId = (value as Record<string, unknown>).placeId;
  if (typeof placeId !== "string" || !UUID.test(placeId)) throw invalid();
  return { placeId };
}

/** As duas colunas do momento, na ordem do SQL: o lugar e a precisão. */
export type ResolvedPlace = { placeId: string; precision: PlacePrecision };

/**
 * Confere que o lugar existe no catálogo e devolve a precisão dele agora: é a
 * precisão do lugar escolhido, copiada para o momento na hora de guardar.
 */
export async function resolvePlace(
  client: PoolClient,
  input: PlaceInput,
): Promise<ResolvedPlace> {
  const result = await client.query<{ precision: PlacePrecision }>({
    text: "SELECT precision FROM places WHERE id = $1",
    values: [input.placeId],
  });
  if (result.rowCount === 0) {
    throw new ValidationError({ message: "Lugar inválido." });
  }
  return { placeId: input.placeId, precision: result.rows[0].precision };
}
