import database from "infra/database";
import { visibleMomentSql } from "models/authorization/moments";
import type { Viewer } from "models/session";

/** Ids de pessoa são texto (UUID ou o id do Better Auth); o resto nem chega ao banco. */
const PERSON_ID = /^[A-Za-z0-9_-]{1,64}$/;

const ALIAS = /^[a-z_]+$/;
const PARAM = /^\$\d+$/;
/** Alias da subconsulta de momentos: um alias de quem chama nunca pode ser este. */
const INNER_MOMENT = "person_moment";

/** Confere o alias e o parâmetro antes de entrarem no SQL. */
function checkSqlNames(userAlias: string, viewerParam: string): void {
  if (!ALIAS.test(userAlias) || userAlias === INNER_MOMENT) {
    throw new Error("Alias de tabela inválido.");
  }
  if (!PARAM.test(viewerParam)) throw new Error("Parâmetro inválido.");
}

/** Sem pedido de exclusão aberto para a conta da linha (sem conferir nomes). */
function noOpenDeletionSql(u: string): string {
  return `NOT EXISTS (
      SELECT 1 FROM deletion_requests dr1
       WHERE dr1.user_id = ${u}.id AND dr1.canceled_at IS NULL)`;
}

/**
 * Trecho de WHERE: "a conta da linha `userAlias` de `users` está ativa para
 * quem olha": é a própria pessoa, ou ela não tem pedido de exclusão aberto.
 * Não diz nada sobre ler a pessoa; serve ao que toda conta do Quintal vê (a
 * foto de perfil e a capa). O alias e o parâmetro (`$n`, com o `viewer.id`)
 * são conferidos; a subconsulta usa `dr1`, que o chamador não pode usar.
 */
export function activePersonSql(
  userAlias: string,
  viewerParam: string,
): string {
  checkSqlNames(userAlias, viewerParam);
  return `(${userAlias}.id = ${viewerParam} OR ${noOpenDeletionSql(userAlias)})`;
}

/**
 * Trecho de WHERE: "quem olha pode ver a pessoa da linha `userAlias` de
 * `users`". É a regra única de visibilidade de pessoa (perfil, mídia, listas):
 * ela mesma; ou, sem pedido de exclusão aberto (o de `activePersonSql`), quem
 * está no círculo dela ou lê pelo menos um momento dela (pelo predicado único).
 * O alias e o parâmetro (`$n`, com o `viewer.id`) são conferidos. As
 * subconsultas usam aliases com algarismo (`c1`, `cm1`, `dr1`) e
 * `person_moment`, que o chamador não pode usar.
 */
export function visiblePersonSql(
  userAlias: string,
  viewerParam: string,
): string {
  checkSqlNames(userAlias, viewerParam);
  const u = userAlias;
  const v = viewerParam;
  return `(${u}.id = ${v}
    OR (${noOpenDeletionSql(u)}
    AND (EXISTS (
      SELECT 1 FROM circles c1
        JOIN circle_members cm1 ON cm1.circle_id = c1.id
       WHERE c1.owner_id = ${u}.id AND cm1.user_id = ${v})
    OR EXISTS (
      SELECT 1 FROM moments ${INNER_MOMENT}
       WHERE ${INNER_MOMENT}.author_id = ${u}.id
         AND ${visibleMomentSql(INNER_MOMENT, v)}))))`;
}

/**
 * Quem olha pode ver que a pessoa existe? Pela `visiblePersonSql`. Para todo
 * o resto, inclusive id desconhecido ou malformado, é falso. Com pedido de
 * exclusão aberto, só ela mesma a vê. A página dela é o mesmo 404 de quem não
 * existe. Uma consulta só.
 */
export async function canSeePerson(
  viewer: Viewer,
  personId: string,
): Promise<boolean> {
  if (typeof personId !== "string" || !PERSON_ID.test(personId)) return false;
  const result = await database.query<{ visible: boolean }>({
    text: `SELECT EXISTS (
             SELECT 1 FROM users u
              WHERE u.id = $2 AND ${visiblePersonSql("u", "$1")}
           ) AS visible`,
    values: [viewer.id, personId],
  });
  return result.rows[0].visible;
}
