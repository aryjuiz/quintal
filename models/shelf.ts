import database from "infra/database";
import { visibleMomentSql } from "models/authorization/moments";
import type { Viewer } from "models/session";

/** Um disco da estante: a música com capa de um registro que quem olha lê. */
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
 * Os discos com capa dos registros que quem olha pode ler, do mais novo para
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
