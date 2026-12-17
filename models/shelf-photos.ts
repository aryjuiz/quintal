import database from "infra/database";
import type { Precision } from "lib/dates";
import { visibleMomentSql } from "models/authorization/moments";
import { toPhotoRef, type PhotoRef } from "models/profile-media";
import type { Viewer } from "models/session";

/** Uma foto de momento, com o que o Varal mostra do momento. */
export type ShelfPhoto = PhotoRef & {
  momentId: string;
  occurredAt: Date;
  occurredPrecision: Precision;
  occurredTz: string;
  /** O lugar chega numa tarefa seguinte; até lá, sempre null. */
  place: string | null;
  body: string;
};

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;

function clampLimit(limit: number | undefined): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) {
    return DEFAULT_LIMIT;
  }
  return Math.min(MAX_LIMIT, Math.max(1, Math.trunc(limit)));
}

type Row = {
  id: string;
  width: number;
  height: number;
  placeholder: string;
  alt: string | null;
  moment_id: string;
  occurred_at: Date;
  occurred_precision: Precision;
  occurred_tz: string;
  body: string;
};

/**
 * As fotos dos registros que quem olha escreveu, do momento mais novo para o
 * mais antigo (as fotos de um momento ficam juntas, pela posição).
 */
export async function listShelfPhotos(
  viewer: Viewer,
  options: { limit?: number } = {},
): Promise<ShelfPhoto[]> {
  const result = await database.query<Row>({
    text: `SELECT md.id, md.width, md.height, md.placeholder, md.alt,
                  m.id AS moment_id, m.occurred_at, m.occurred_precision,
                  m.occurred_tz, m.body
           FROM moments m
           JOIN moment_media mm ON mm.moment_id = m.id
           JOIN media md ON md.id = mm.media_id
           WHERE ${visibleMomentSql("m", "$1")}
             -- A estante é sua: concessões de leitura da M3 não trazem fotos dos outros.
             AND m.author_id = $1
             AND md.status = 'ready' AND md.owner_id = m.author_id
           ORDER BY m.occurred_at DESC, m.id DESC, mm.position
           LIMIT $2`,
    values: [viewer.id, clampLimit(options.limit)],
  });
  return result.rows.map((row) => ({
    ...toPhotoRef(row),
    momentId: row.moment_id,
    occurredAt: row.occurred_at,
    occurredPrecision: row.occurred_precision,
    occurredTz: row.occurred_tz,
    place: null,
    body: row.body,
  }));
}
