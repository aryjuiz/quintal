import database from "infra/database";
import { ratingFromHalves, type TasteKind, type TasteStatus } from "lib/taste";
import { visibleMomentSql } from "models/authorization/moments";
import type { Viewer } from "models/session";

/** Um disco da estante: a música com capa de um registro seu. */
export type ShelfDisc = {
  momentId: string;
  title: string;
  artist: string;
  artworkUrl: string;
  addedAt: Date;
};

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;

function clampLimit(limit: number | undefined): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) {
    return DEFAULT_LIMIT;
  }
  return Math.min(MAX_LIMIT, Math.max(1, Math.trunc(limit)));
}

/**
 * A chave do disco: o provedor e o id dele; na música escrita à mão, o título
 * e o artista sem diferença de maiúsculas. O mesmo disco entra uma vez só.
 */
const DISC_KEY = `CASE WHEN m.context_song->>'providerId' IS NOT NULL
    THEN (m.context_song->>'provider') || ':' || (m.context_song->>'providerId')
    ELSE 'manual:' || lower(m.context_song->>'title') || '|' ||
      lower(m.context_song->>'artist')
  END`;

type ShelfRow = {
  moment_id: string;
  title: string;
  artist: string;
  artwork_url: string;
  added_at: Date;
};

/**
 * Os discos com capa dos registros que quem olha escreveu, do mais novo para
 * o mais antigo. Um disco ligado a vários registros vale pelo mais recente.
 */
export async function listShelfDiscs(
  viewer: Viewer,
  options: { limit?: number } = {},
): Promise<ShelfDisc[]> {
  const result = await database.query<ShelfRow>({
    text: `SELECT moment_id, title, artist, artwork_url, added_at FROM (
             SELECT DISTINCT ON (${DISC_KEY})
               m.id AS moment_id,
               m.context_song->>'title' AS title,
               m.context_song->>'artist' AS artist,
               m.context_song->>'artworkUrl' AS artwork_url,
               m.created_at AS added_at
             FROM moments m
             WHERE ${visibleMomentSql("m", "$1")}
               -- A estante é sua: concessões de leitura da M3 não trazem discos dos outros.
               AND m.author_id = $1
               AND m.context_song->>'artworkUrl' IS NOT NULL
             ORDER BY ${DISC_KEY}, m.created_at DESC, m.id DESC
           ) discs
           ORDER BY added_at DESC, moment_id DESC
           LIMIT $2`,
    values: [viewer.id, clampLimit(options.limit)],
  });
  return result.rows.map((row) => ({
    momentId: row.moment_id,
    title: row.title,
    artist: row.artist,
    artworkUrl: row.artwork_url,
    addedAt: row.added_at,
  }));
}

/**
 * Um livro da estante: a obra ligada a um registro seu, com o status e a nota
 * do registro mais recente. Sem capa (`coverUrl` null) também entra: livro
 * escrito à mão ou obra sem capa no Open Library.
 */
export type ShelfBook = {
  momentId: string;
  itemId: string;
  title: string;
  author: string | null;
  year: number | null;
  coverUrl: string | null;
  status: TasteStatus;
  /** De ½ a 5 estrelas, ou null. */
  rating: number | null;
  addedAt: Date;
};

/** Um filme ou série da Locadora, no mesmo jeito do livro. */
export type ShelfFilm = {
  momentId: string;
  itemId: string;
  kind: "film" | "series";
  title: string;
  year: number | null;
  posterUrl: string | null;
  status: TasteStatus;
  /** De ½ a 5 estrelas, ou null. */
  rating: number | null;
  addedAt: Date;
};

type ShelfTasteRow = {
  moment_id: string;
  item_id: string;
  kind: TasteKind;
  title: string;
  creator: string | null;
  year: number | null;
  cover_url: string | null;
  status: TasteStatus;
  rating: number | null;
  added_at: Date;
};

/**
 * As obras dos tipos pedidos nos registros que quem olha escreveu, do mais
 * novo para o mais antigo. Uma obra ligada a vários registros vale pelo mais
 * recente (o status e a nota de agora).
 */
async function listShelfTaste(
  viewer: Viewer,
  kinds: TasteKind[],
  limit: number | undefined,
): Promise<ShelfTasteRow[]> {
  const result = await database.query<ShelfTasteRow>({
    text: `SELECT * FROM (
             SELECT DISTINCT ON (t.id)
               m.id AS moment_id, t.id AS item_id, t.kind, t.title,
               t.creator, t.year, t.cover_url,
               m.taste_status AS status, m.rating, m.created_at AS added_at
             FROM moments m
             JOIN taste_items t ON t.id = m.taste_item_id
             WHERE ${visibleMomentSql("m", "$1")}
               -- A estante é sua: concessões de leitura da M3 não trazem obras dos outros.
               AND m.author_id = $1
               AND t.kind = ANY($3)
             ORDER BY t.id, m.created_at DESC, m.id DESC
           ) works
           ORDER BY added_at DESC, moment_id DESC
           LIMIT $2`,
    values: [viewer.id, clampLimit(limit), kinds],
  });
  return result.rows;
}

/** Os livros da Biblioteca. */
export async function listShelfBooks(
  viewer: Viewer,
  options: { limit?: number } = {},
): Promise<ShelfBook[]> {
  const rows = await listShelfTaste(viewer, ["book"], options.limit);
  return rows.map((row) => ({
    momentId: row.moment_id,
    itemId: row.item_id,
    title: row.title,
    author: row.creator,
    year: row.year,
    coverUrl: row.cover_url,
    status: row.status,
    rating: ratingFromHalves(row.rating),
    addedAt: row.added_at,
  }));
}

/** Os filmes e as séries da Locadora. */
export async function listShelfFilms(
  viewer: Viewer,
  options: { limit?: number } = {},
): Promise<ShelfFilm[]> {
  const rows = await listShelfTaste(viewer, ["film", "series"], options.limit);
  return rows.map((row) => ({
    momentId: row.moment_id,
    itemId: row.item_id,
    kind: row.kind as ShelfFilm["kind"],
    title: row.title,
    year: row.year,
    posterUrl: row.cover_url,
    status: row.status,
    rating: ratingFromHalves(row.rating),
    addedAt: row.added_at,
  }));
}
