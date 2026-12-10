import database from "infra/database";
import { visibleMomentSql } from "models/authorization/moments";
import type { Viewer } from "models/session";

/** Ids de pessoa são texto (UUID ou o id do Better Auth); o resto nem chega ao banco. */
const PERSON_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Quem olha pode ver que a pessoa existe? Só quando é ela mesma, quando está
 * no círculo dela ou quando lê pelo menos um momento dela (pelo predicado
 * único). Para todo o resto, inclusive id desconhecido ou malformado, é
 * falso. Com pedido de exclusão aberto, só ela mesma a vê. A página dela é o
 * mesmo 404 de quem não existe. Uma consulta só.
 */
export async function canSeePerson(
  viewer: Viewer,
  personId: string,
): Promise<boolean> {
  if (typeof personId !== "string" || !PERSON_ID.test(personId)) return false;
  const result = await database.query<{ visible: boolean }>({
    text: `SELECT EXISTS (
             SELECT 1 FROM users u
              WHERE u.id = $2
                AND (u.id = $1
                     OR (NOT EXISTS (SELECT 1 FROM deletion_requests dr
                                      WHERE dr.user_id = u.id
                                        AND dr.canceled_at IS NULL)
                         AND (EXISTS (SELECT 1 FROM circles c
                                        JOIN circle_members cm ON cm.circle_id = c.id
                                       WHERE c.owner_id = u.id AND cm.user_id = $1)
                              OR EXISTS (SELECT 1 FROM moments m
                                          WHERE m.author_id = u.id
                                            AND ${visibleMomentSql("m", "$1")}))))
           ) AS visible`,
    values: [viewer.id, personId],
  });
  return result.rows[0].visible;
}
