import {
  fetchProviderJson,
  providerFailure,
  text,
} from "infra/providers/fetch-json";
import type { CatalogEntry } from "lib/taste";

type Result = {
  id?: unknown;
  media_type?: unknown;
  title?: unknown;
  name?: unknown;
  original_title?: unknown;
  original_name?: unknown;
  release_date?: unknown;
  first_air_date?: unknown;
  poster_path?: unknown;
};

type Media = "movie" | "tv";

const API = "https://api.themoviedb.org/3";
const POSTER = "https://image.tmdb.org/t/p/w342";
const POSTER_PATH = /^\/[A-Za-z0-9]{1,64}\.(jpg|png)$/;
const EXTERNAL_ID = /^(movie|tv):(\d{1,10})$/;
const TITLE_MAX = 300;
const RESULTS = 8;

const clean = (value: unknown): string | null =>
  text(value)?.normalize("NFC").trim() ?? null;

/**
 * A credencial do TMDB, só no servidor: `TMDB_API_KEY` na Vercel (variável
 * sensível) e no `.env.development.local` (nunca no `.env.development`, que é
 * versionado). Vazia conta como ausente.
 */
export function tmdbApiKey(): string | undefined {
  const key = process.env.TMDB_API_KEY?.trim();
  return key ? key : undefined;
}

/**
 * Monta o pedido com a chave: um token de leitura (v4, começa com "eyJ") vai
 * no cabeçalho; uma chave v3 vai em `api_key`. O endereço nunca vai para log.
 * Sem chave configurada, é ServiceError antes de qualquer pedido.
 */
async function getTmdb(
  path: string,
  params: Record<string, string>,
  fetchImpl: typeof fetch,
  apiKey: string | undefined,
): Promise<unknown> {
  if (!apiKey) throw providerFailure("tmdb", "config");
  const url = new URL(`${API}${path}`);
  const bearer = apiKey.startsWith("eyJ");
  url.search = new URLSearchParams({
    ...params,
    ...(bearer ? {} : { api_key: apiKey }),
  }).toString();
  return fetchProviderJson(
    "tmdb",
    url,
    fetchImpl,
    bearer ? { authorization: `Bearer ${apiKey}` } : {},
  );
}

/** Um filme ou série do TMDB como entrada do catálogo; o resto vira null. */
function toEntry(media: Media, result: Result): CatalogEntry | null {
  if (typeof result.id !== "number" || !Number.isInteger(result.id)) {
    return null;
  }
  const title = clean(media === "movie" ? result.title : result.name);
  if (title === null || title.length > TITLE_MAX) return null;
  const date = clean(
    media === "movie" ? result.release_date : result.first_air_date,
  );
  const year = date && /^\d{4}-/.test(date) ? Number(date.slice(0, 4)) : null;
  const poster =
    typeof result.poster_path === "string" &&
    POSTER_PATH.test(result.poster_path)
      ? result.poster_path
      : null;
  const original = clean(
    media === "movie" ? result.original_title : result.original_name,
  );
  return {
    kind: media === "movie" ? "film" : "series",
    provider: "tmdb",
    externalId: `${media}:${result.id}`,
    title,
    creator: null,
    year: year !== null && year >= 1 && year <= 2100 ? year : null,
    coverUrl: poster && `${POSTER}${poster}`,
    snapshot: { originalTitle: original, posterPath: poster },
  };
}

/**
 * Busca filmes e séries no TMDB, em português, sem conteúdo adulto, até 8.
 * Pessoas e outros tipos ficam de fora. A sinopse não é guardada.
 */
export async function searchTmdb(
  term: string,
  fetchImpl: typeof fetch = fetch,
  apiKey: string | undefined = tmdbApiKey(),
): Promise<CatalogEntry[]> {
  const body = (await getTmdb(
    "/search/multi",
    { query: term, language: "pt-BR", include_adult: "false", page: "1" },
    fetchImpl,
    apiKey,
  )) as { results?: unknown } | null;
  if (!Array.isArray(body?.results)) throw providerFailure("tmdb", "shape");
  return (body.results as Result[])
    .flatMap((result) => {
      const media = result.media_type;
      if (media !== "movie" && media !== "tv") return [];
      return toEntry(media, result) ?? [];
    })
    .slice(0, RESULTS);
}

/**
 * Uma obra pelo id externo ("movie:603", "tv:1396"), para atualizar o
 * catálogo antes de os dados passarem de 6 meses. Id de outro formato: null.
 */
export async function fetchTmdbItem(
  externalId: string,
  fetchImpl: typeof fetch = fetch,
  apiKey: string | undefined = tmdbApiKey(),
): Promise<CatalogEntry | null> {
  const match = EXTERNAL_ID.exec(externalId);
  if (!match) return null;
  const media = match[1] as Media;
  const body = await getTmdb(
    `/${media}/${match[2]}`,
    { language: "pt-BR" },
    fetchImpl,
    apiKey,
  );
  if (body === null || typeof body !== "object") {
    throw providerFailure("tmdb", "shape");
  }
  return toEntry(media, body as Result);
}
