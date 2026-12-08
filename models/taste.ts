import database from "infra/database";
import { ServiceError, ValidationError } from "infra/errors";
import { searchOpenLibrary } from "infra/taste/openlibrary";
import type { PoolClient, QueryConfig } from "pg";
import {
  halvesFromRating,
  isSafeCoverUrl,
  isTasteStatus,
  manualTaste,
  type CatalogEntry,
  type TasteKind,
  type TasteStatus,
} from "lib/taste";
import {
  TASTE_ITEM_JSON,
  UUID,
  type TasteInput,
  type TasteItem,
} from "models/moment-data";
import { consumeRateLimit } from "models/rate-limit";
import type { Viewer } from "models/session";

const TERM_MAX = 100;
const SEARCH_LIMIT = { windowSeconds: 60, max: 30 };
const CACHE_MS = 10 * 60_000;
const CACHE_MAX = 500;

const UNAVAILABLE =
  "A busca de livros está indisponível agora. Você pode escrever o livro à mão.";

/**
 * Resultados recentes por pessoa e termo, só na memória desta instância. Por
 * pessoa: um cache comum deixaria alguém descobrir, pela pressa da resposta,
 * o que outra pessoa buscou.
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
  const result = await database.query<{ external_id: string; item: TasteItem }>(
    {
      text: `INSERT INTO taste_items AS t (kind, provider, external_id, title,
               creator, year, cover_url, snapshot)
             SELECT * FROM unnest($1::text[], $2::text[], $3::text[],
               $4::text[], $5::text[], $6::smallint[], $7::text[], $8::jsonb[])
             ON CONFLICT (provider, external_id) DO UPDATE SET
               title = EXCLUDED.title, creator = EXCLUDED.creator,
               year = EXCLUDED.year, cover_url = EXCLUDED.cover_url,
               snapshot = EXCLUDED.snapshot, fetched_at = now()
             RETURNING t.external_id, ${TASTE_ITEM_JSON("t")} AS item`,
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
    },
  );
  const byId = new Map(result.rows.map((row) => [row.external_id, row.item]));
  return entries.flatMap((e) => byId.get(e.externalId) ?? []);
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
 * Busca livros para o momento: termo de 1 a 100 caracteres, 30 buscas por
 * minuto por pessoa, Open Library e catálogo comum. O composer manda depois só
 * o id do item escolhido, então ninguém altera o catálogo pelo formulário. O
 * termo não vai para log.
 */
export async function searchBooks(
  viewer: Viewer,
  q: string,
  deps: { openLibrary?: typeof searchOpenLibrary; now?: number } = {},
): Promise<TasteItem[]> {
  const term = typeof q === "string" ? q.trim() : "";
  if (term === "") {
    throw new ValidationError({
      message: "Escreva o título de um livro ou o nome de quem escreveu.",
    });
  }
  if (Array.from(term).length > TERM_MAX) {
    throw new ValidationError({ message: "A busca passou de 100 caracteres." });
  }
  await consumeRateLimit(`books:${viewer.id}`, SEARCH_LIMIT);

  const now = deps.now ?? Date.now();
  const key = `${viewer.id}:book:${term.toLocaleLowerCase("pt-BR")}`;
  const hit = cached(key, now);
  if (hit) return hit;

  const openLibrary = deps.openLibrary ?? searchOpenLibrary;
  let entries: CatalogEntry[];
  try {
    entries = await openLibrary(term);
  } catch (error) {
    if (error instanceof ServiceError) {
      throw new ServiceError({ message: UNAVAILABLE });
    }
    throw error;
  }
  const items = await upsertCatalog(unique(entries));
  remember(key, now, items);
  return items;
}

const invalidTaste = () => new ValidationError({ message: "Livro inválido." });

/**
 * Confere a forma do gosto que chega de fora (o formulário). Ausente, null ou
 * vazio: null. O resto precisa de um item (pelo id ou escrito à mão), um
 * status do tipo da obra e uma nota de ½ a 5 ou null. Se o item existe e se
 * pode ser usado, quem confere é `resolveTaste`.
 */
export function parseTasteInput(value: unknown): TasteInput | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "object" || Array.isArray(value)) throw invalidTaste();
  const taste = value as Record<string, unknown>;
  const rating = ratingInput(taste.rating);
  if ("itemId" in taste) {
    if (typeof taste.itemId !== "string" || !UUID.test(taste.itemId)) {
      throw invalidTaste();
    }
    // O status depende do tipo do item: resolveTaste confere de novo.
    if (typeof taste.status !== "string") throw invalidTaste();
    return {
      itemId: taste.itemId,
      status: taste.status as TasteStatus,
      rating,
    };
  }
  const manual = taste.manual as Record<string, unknown> | undefined;
  if (!manual || typeof manual !== "object" || manual.kind !== "book") {
    throw invalidTaste();
  }
  const checked = manualTaste({
    title: typeof manual.title === "string" ? manual.title : "",
    creator: typeof manual.creator === "string" ? manual.creator : "",
    year:
      typeof manual.year === "number" && Number.isInteger(manual.year)
        ? String(manual.year)
        : manual.year === null || manual.year === undefined
          ? ""
          : "inválido",
  });
  if ("error" in checked) throw new ValidationError({ message: checked.error });
  const status = taste.status;
  if (!isTasteStatus("book", status)) throw invalidTaste();
  return { manual: { kind: "book", ...checked.item }, status, rating };
}

function ratingInput(value: unknown): number | null {
  const halves = halvesFromRating(value);
  return halves === null ? null : halves / 2;
}

/** O que vai nas colunas do momento: o item, o status e a nota em meias. */
export type ResolvedTaste = {
  itemId: string;
  status: TasteStatus;
  halves: number | null;
};

/**
 * Liga o gosto a um item do catálogo. Um id precisa ser de um item de
 * provedor ou de um escrito à mão por quem escreve; qualquer outro (inclusive
 * o de outra pessoa) é Livro inválido, sem dizer se existe. O escrito à mão
 * novo entra aqui, com quem escreve como dono.
 */
export async function resolveTaste(
  client: PoolClient,
  viewer: Viewer,
  input: TasteInput,
): Promise<ResolvedTaste> {
  let itemId: string;
  let kind: TasteKind;
  if ("itemId" in input) {
    const found = await client.query<{ id: string; kind: TasteKind }>({
      text: `SELECT id, kind FROM taste_items
             WHERE id = $1 AND (owner_id IS NULL OR owner_id = $2)`,
      values: [input.itemId, viewer.id],
    });
    if (found.rowCount === 0) throw invalidTaste();
    ({ id: itemId, kind } = found.rows[0]);
  } else {
    const { manual } = input;
    const created = await client.query<{ id: string }>({
      text: `INSERT INTO taste_items (kind, provider, owner_id, title, creator, year)
             VALUES ($1, 'manual', $2, $3, $4, $5) RETURNING id`,
      values: [
        manual.kind,
        viewer.id,
        manual.title,
        manual.creator,
        manual.year,
      ],
    });
    itemId = created.rows[0].id;
    kind = manual.kind;
  }
  if (!isTasteStatus(kind, input.status)) throw invalidTaste();
  const halves = halvesFromRating(input.rating);
  if (halves !== null && input.status === "want") {
    throw new ValidationError({
      message: "A nota fica para depois de ler.",
    });
  }
  return { itemId, status: input.status, halves };
}

/**
 * Apaga itens escritos à mão de `ownerId` que nenhum momento usa mais (nem os
 * apagados que ainda podem voltar). Itens de provedor ficam: são de todos.
 */
export async function deleteOrphanManualItems(
  client: { query: (config: QueryConfig) => Promise<unknown> },
  ownerId: string | null,
): Promise<void> {
  await client.query({
    text: `DELETE FROM taste_items t
           WHERE t.provider = 'manual'
             AND ($1::text IS NULL OR t.owner_id = $1)
             AND NOT EXISTS (SELECT 1 FROM moments m WHERE m.taste_item_id = t.id)`,
    values: [ownerId],
  });
}
