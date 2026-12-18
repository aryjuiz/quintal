/**
 * Quem pode ver uma foto. Toda leitura de mídia passa por aqui.
 *
 * - Foto de momento segue `visibleMomentSql`: o que valer para o momento vale
 *   para a foto, sem mudar nada neste arquivo.
 * - Foto de perfil e capa seguem `visibleProfileMediaSql`: toda conta vê, menos
 *   a de quem tem pedido de exclusão aberto (`activePersonSql`, da fase 1).
 *   Decisão da pessoa dona (fase 3).
 * - Foto própria ainda solta (no composer, sem momento) é visível ao dono.
 *
 * O `alias` e o parâmetro (`$n`, com o `viewer.id` no valor) são conferidos,
 * como em `models/authorization/moments`, para que nada de fora entre no texto
 * da consulta.
 */
import { visibleMomentSql } from "models/authorization/moments";
import { activePersonSql } from "models/authorization/people";

const ALIAS = /^[a-z_]+$/;
const PARAM = /^\$\d+$/;
// Nomes usados nas subconsultas abaixo e nas de `models/authorization`.
const RESERVED = new Set([
  "m",
  "mm",
  "mf",
  "u",
  "dr1",
  "c1",
  "cm1",
  "person_moment",
]);

function check(alias: string, viewerParam: string): void {
  if (!ALIAS.test(alias)) throw new Error("Alias de tabela inválido.");
  if (!PARAM.test(viewerParam)) throw new Error("Parâmetro inválido.");
}

/** Foto de perfil e capa: toda conta vê, menos conta em exclusão. */
export function visibleProfileMediaSql(
  userAlias: string,
  viewerParam: string,
): string {
  check(userAlias, viewerParam);
  return activePersonSql(userAlias, viewerParam);
}

/** Mídia `alias` visível ao `viewerParam`: pronta E (de momento, de perfil ou própria e solta). */
export function visibleMediaSql(alias: string, viewerParam: string): string {
  check(alias, viewerParam);
  if (RESERVED.has(alias)) throw new Error("Alias de tabela reservado.");
  // A foto só vale pelo momento ou perfil de quem é dona dela (`owner_id`):
  // um vínculo feito por engano com foto alheia nunca a abre para quem ligou.
  // Nenhum ramo compara com o viewer; isso fica com os predicados de acesso.
  return `(${alias}.status = 'ready' AND (
    EXISTS (
      SELECT 1 FROM moment_media mm JOIN moments m ON m.id = mm.moment_id
      WHERE mm.media_id = ${alias}.id AND m.author_id = ${alias}.owner_id AND ${visibleMomentSql("m", viewerParam)}
    )
    OR EXISTS (
      SELECT 1 FROM users u
      WHERE (u.avatar_media_id = ${alias}.id OR u.cover_media_id = ${alias}.id)
        AND u.id = ${alias}.owner_id AND ${visibleProfileMediaSql("u", viewerParam)}
    )
    OR (
      ${alias}.owner_id = ${viewerParam} AND ${alias}.purpose = 'moment'
      AND NOT EXISTS (SELECT 1 FROM moment_media mf WHERE mf.media_id = ${alias}.id)
    )
  ))`;
}
