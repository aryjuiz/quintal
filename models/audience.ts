import type { PoolClient } from "pg";
import database from "infra/database";
import { NotFoundError } from "infra/errors";
import type { Audience } from "lib/audience";
import { authoredMomentSql } from "models/authorization/moments";
import { ensureCircle } from "models/circle";
import type { Viewer } from "models/session";

/**
 * Deixa as concessões do momento iguais à plateia pedida. Só o autor, num
 * momento vivo; outro caso é 404. A concessão que já existe com o mesmo
 * destino fica como está, com a data original.
 */
export async function setAudience(
  client: PoolClient,
  viewer: Viewer,
  momentId: string,
  audience: Audience,
): Promise<void> {
  const locked = await client.query({
    text: `SELECT 1 FROM moments m
           WHERE m.id = $2 AND ${authoredMomentSql("m", "$1")}
             AND m.deleted_at IS NULL
           FOR UPDATE`,
    values: [viewer.id, momentId],
  });
  if (locked.rowCount === 0) throw new NotFoundError();

  const keep = audience === "private" ? null : audience;
  await client.query({
    text: `DELETE FROM moment_grants
           WHERE moment_id = $1 AND ($2::text IS NULL OR target <> $2)`,
    values: [momentId, keep],
  });
  if (audience === "circle") {
    const circleId = await ensureCircle(client, viewer.id);
    await client.query({
      text: `INSERT INTO moment_grants (moment_id, target, circle_id)
             VALUES ($1, 'circle', $2) ON CONFLICT (moment_id, target) DO NOTHING`,
      values: [momentId, circleId],
    });
  } else if (audience === "quintal") {
    await client.query({
      text: `INSERT INTO moment_grants (moment_id, target)
             VALUES ($1, 'quintal') ON CONFLICT (moment_id, target) DO NOTHING`,
      values: [momentId],
    });
  }
}

/** A plateia de cada momento do próprio viewer, numa consulta só. */
export async function readAudiences(
  viewer: Viewer,
  momentIds: string[],
): Promise<Map<string, Audience>> {
  const map = new Map<string, Audience>();
  if (momentIds.length === 0) return map;
  const result = await database.query({
    text: `SELECT m.id,
                  CASE WHEN bool_or(g.target = 'quintal') THEN 'quintal'
                       WHEN bool_or(g.target = 'circle') THEN 'circle'
                       ELSE 'private' END AS audience
           FROM moments m
           LEFT JOIN moment_grants g ON g.moment_id = m.id
           WHERE m.id = ANY($2::uuid[]) AND ${authoredMomentSql("m", "$1")}
           GROUP BY m.id`,
    values: [viewer.id, momentIds],
  });
  for (const row of result.rows) map.set(row.id, row.audience as Audience);
  return map;
}
