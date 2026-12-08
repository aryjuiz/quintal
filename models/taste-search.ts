import database from "infra/database";
import { ServiceError, ValidationError } from "infra/errors";
import { logger } from "infra/logger";
import { searchOpenLibrary } from "infra/taste/openlibrary";
import { fetchTmdbItem, searchTmdb, tmdbApiKey } from "infra/taste/tmdb";
import { isSafeCoverUrl, type CatalogEntry } from "lib/taste";
import { TASTE_ITEM_JSON, type TasteItem } from "models/moment-data";
import { consumeRateLimit } from "models/rate-limit";
import type { Viewer } from "models/session";

// A busca de livros (Open Library) e de filmes e séries (TMDB) e o catálogo
// comum que ela preenche. O composer manda depois só o id do item escolhido,
// então ninguém altera o catálogo pelo formulário. O termo não vai para log.

type Search = (term: string) => Promise<CatalogEntry[]>;
export type SearchGroup = "book" | "film";

const GROUPS: Record<
  SearchGroup,
  { rateKey: string; empty: string; unavailable: string }
> = {
  book: {
    rateKey: "books",
    empty: "Escreva o título de um livro ou o nome de quem escreveu.",
    unavailable:
      "A busca de livros está indisponível agora. Você pode escrever o livro à mão.",
  },
  film: {
    rateKey: "films",
    empty: "Escreva o título de um filme ou de uma série.",
    unavailable:
      "A busca de filmes está indisponível agora. Você pode escrever o filme à mão.",
  },
};

const TERM_MAX = 100;
const SEARCH_LIMIT = { windowSeconds: 60, max: 30 };
const CACHE_MS = 10 * 60_000;
const CACHE_MAX = 500;

/**
 * Resultados recentes por tipo e termo, comuns a todos, só na memória desta
 * instância. Risco aceito pela pessoa dona em 08/12/2026, para rever antes da
 * M3 (círculo): uma resposta instantânea pode revelar que alguém buscou o
 * mesmo termo há pouco. O resultado em si não leva nada de quem buscou.
 */
const cache = new Map<string, { at: number; items: TasteItem[] }>();

function cached(key: string, now: number): TasteItem[] | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (now - hit.at > CACHE_MS) {
    cache.delete(key);
    return null;
  }
  return hit.items;
}

function remember(key: string, now: number, items: TasteItem[]): void {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: now, items });
}

/**
 * Guarda as obras no catálogo comum (uma linha por provedor + id externo) e
 * atualiza o que já estava, com `fetched_at` novo. Devolve na ordem recebida.
 * A ordem do INSERT segue o id externo, para duas buscas ao mesmo tempo não
 * travarem uma à outra.
 */
async function upsertCatalog(entries: CatalogEntry[]): Promise<TasteItem[]> {
  if (entries.length === 0) return [];
  const sorted = [...entries].sort((a, b) =>
    a.externalId < b.externalId ? -1 : 1,
  );
  const result = await database.query<{
    provider: string;
    external_id: string;
    item: TasteItem;
  }>({
    text: `INSERT INTO taste_items AS t (kind, provider, external_id, title,
             creator, year, cover_url, snapshot)
           SELECT * FROM unnest($1::text[], $2::text[], $3::text[],
             $4::text[], $5::text[], $6::smallint[], $7::text[], $8::jsonb[])
           ON CONFLICT (provider, external_id) DO UPDATE SET
             title = EXCLUDED.title, creator = EXCLUDED.creator,
             year = EXCLUDED.year, cover_url = EXCLUDED.cover_url,
             snapshot = EXCLUDED.snapshot, fetched_at = now()
           RETURNING t.provider, t.external_id, ${TASTE_ITEM_JSON("t")} AS item`,
    values: [
      sorted.map((e) => e.kind),
      sorted.map((e) => e.provider),
      sorted.map((e) => e.externalId),
      sorted.map((e) => e.title),
      sorted.map((e) => e.creator),
      sorted.map((e) => e.year),
      sorted.map((e) => (isSafeCoverUrl(e.coverUrl) ? e.coverUrl : null)),
      sorted.map((e) => JSON.stringify(e.snapshot)),
    ],
  });
  const key = (provider: string, id: string) => `${provider}|${id}`;
  const byKey = new Map(
    result.rows.map((row) => [key(row.provider, row.external_id), row.item]),
  );
  return entries.flatMap((e) => byKey.get(key(e.provider, e.externalId)) ?? []);
}

/** Tira duplicatas do provedor (a mesma obra duas vezes na resposta). */
function unique(entries: CatalogEntry[]): CatalogEntry[] {
  const seen = new Set<string>();
  return entries.filter((e) => {
    if (seen.has(e.externalId)) return false;
    seen.add(e.externalId);
    return true;
  });
}

/**
 * Busca obras para o momento: termo de 1 a 100 caracteres, 30 buscas por
 * minuto por pessoa e por tipo, o provedor do tipo e o catálogo comum.
 */
async function searchTaste(
  viewer: Viewer,
  group: SearchGroup,
  q: string,
  search: Search,
  now: number,
  /** Confere, depois do termo e do limite, se o provedor está configurado. */
  ready: () => void = () => {},
): Promise<TasteItem[]> {
  const rules = GROUPS[group];
  const term = typeof q === "string" ? q.trim() : "";
  if (term === "") throw new ValidationError({ message: rules.empty });
  if (Array.from(term).length > TERM_MAX) {
    throw new ValidationError({ message: "A busca passou de 100 caracteres." });
  }
  await consumeRateLimit(`${rules.rateKey}:${viewer.id}`, SEARCH_LIMIT);
  ready();

  const key = `${group}:${term.toLocaleLowerCase("pt-BR")}`;
  const hit = cached(key, now);
  if (hit) return hit;

  let entries: CatalogEntry[];
  try {
    entries = await search(term);
  } catch (error) {
    if (error instanceof ServiceError) {
      throw new ServiceError({ message: rules.unavailable });
    }
    throw error;
  }
  const items = await upsertCatalog(unique(entries));
  remember(key, now, items);
  return items;
}

/** Livros no Open Library. */
export function searchBooks(
  viewer: Viewer,
  q: string,
  deps: { openLibrary?: Search; now?: number } = {},
): Promise<TasteItem[]> {
  return searchTaste(
    viewer,
    "book",
    q,
    deps.openLibrary ?? searchOpenLibrary,
    deps.now ?? Date.now(),
  );
}

const NOT_CONFIGURED =
  "A busca de filmes ainda não foi configurada. Você pode escrever o filme à mão.";

/**
 * Filmes e séries no TMDB. Sem `TMDB_API_KEY`, depois de conferir o termo e o
 * limite, um 503 que diz isso, sem chamar o TMDB; o resto do composer segue
 * funcionando.
 */
export function searchFilms(
  viewer: Viewer,
  q: string,
  deps: { tmdb?: Search; now?: number } = {},
): Promise<TasteItem[]> {
  return searchTaste(
    viewer,
    "film",
    q,
    deps.tmdb ?? ((term) => searchTmdb(term)),
    deps.now ?? Date.now(),
    () => {
      if (!deps.tmdb && !tmdbApiKey()) {
        throw new ServiceError({ message: NOT_CONFIGURED });
      }
    },
  );
}

const DAY_MS = 24 * 60 * 60_000;
/** O TMDB pede dados com no máximo 6 meses; atualizamos aos 5. */
export const TMDB_REFRESH_AFTER_DAYS = 150;
const REFRESH_BATCH = 50;

/**
 * Atualiza as obras do TMDB buscadas há mais de 5 meses, as mais antigas
 * primeiro, até 50 por vez (a rotina diária dá conta do resto). Uma obra que
 * falha fica para a próxima; sem chave ou com o TMDB fora do ar, para.
 * Devolve quantas foram atualizadas.
 */
export async function refreshStaleTmdbItems(
  now: Date = new Date(),
  deps: {
    fetchItem?: (externalId: string) => Promise<CatalogEntry | null>;
  } = {},
): Promise<number> {
  const fetchItem = deps.fetchItem ?? ((id: string) => fetchTmdbItem(id));
  const stale = await database.query<{ external_id: string }>({
    text: `SELECT external_id FROM taste_items
           WHERE provider = 'tmdb' AND fetched_at < $1
           ORDER BY fetched_at LIMIT $2`,
    values: [
      new Date(now.getTime() - TMDB_REFRESH_AFTER_DAYS * DAY_MS),
      REFRESH_BATCH,
    ],
  });
  const fresh: CatalogEntry[] = [];
  let failures = 0;
  for (const { external_id } of stale.rows) {
    try {
      const entry = await fetchItem(external_id);
      if (entry) fresh.push(entry);
    } catch (error) {
      if (!(error instanceof ServiceError)) throw error;
      failures += 1;
      // Duas falhas seguidas no começo: o TMDB está fora ou sem chave.
      if (fresh.length === 0 && failures >= 2) break;
    }
  }
  if (failures > 0) logger.warn("taste.tmdb_refresh_failed", { failures });
  return (await upsertCatalog(fresh)).length;
}
