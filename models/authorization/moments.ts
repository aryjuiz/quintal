/**
 * O único lugar que decide quem vê e quem mexe num momento.
 *
 * - `visibleMomentSql`: quem pode LER. O autor; quem está no círculo do autor,
 *   quando o momento tem a concessão 'circle'; e todo mundo com conta, quando
 *   tem a concessão 'quintal'. Nunca o que foi apagado. A concessão de círculo
 *   só vale para o círculo do próprio autor: uma linha apontando para o círculo
 *   de outra pessoa não abre nada. Quem pediu a exclusão da conta some para
 *   todos, na hora, e só ela lê o que escreveu; ao cancelar, tudo volta.
 * - `ownMomentSql`: o que é SÓ SEU, para as páginas que são suas (diário,
 *   calendário, exportação, estantes). Sempre junto de `visibleMomentSql`, que
 *   tira os apagados; concessões de leitura nunca trazem momentos dos outros.
 * - `authoredMomentSql`: quem pode ESCREVER (editar, apagar, restaurar). Só o
 *   autor, apagado ou não; cada escrita junta `deleted_at IS NULL` quando
 *   precisa. Concessões de leitura nunca dão escrita.
 *
 * Os três devolvem um trecho de SQL para o WHERE. O `alias` e o parâmetro
 * (`$n`, com o `viewer.id` no valor) são conferidos para que nada de fora
 * entre no texto da consulta. As subconsultas usam aliases com algarismo
 * (`g0`, `c0`, `cm0`), que um alias válido nunca tem: nada é sombreado.
 */

const ALIAS = /^[a-z_]+$/;
const PARAM = /^\$\d+$/;

function check(alias: string, viewerParam: string): void {
  if (!ALIAS.test(alias)) throw new Error("Alias de tabela inválido.");
  if (!PARAM.test(viewerParam)) throw new Error("Parâmetro inválido.");
}

export function visibleMomentSql(alias: string, viewerParam: string): string {
  check(alias, viewerParam);
  const m = alias;
  const v = viewerParam;
  return `(${m}.deleted_at IS NULL AND (
    ${m}.author_id = ${v}
    OR (NOT EXISTS (
      SELECT 1 FROM deletion_requests dr0
       WHERE dr0.user_id = ${m}.author_id AND dr0.canceled_at IS NULL)
    AND EXISTS (
      SELECT 1 FROM moment_grants g0
       WHERE g0.moment_id = ${m}.id
         AND (g0.target = 'quintal'
              OR EXISTS (SELECT 1 FROM circles c0
                           JOIN circle_members cm0 ON cm0.circle_id = c0.id
                          WHERE c0.id = g0.circle_id
                            AND c0.owner_id = ${m}.author_id
                            AND cm0.user_id = ${v}))))))`;
}

export function ownMomentSql(alias: string, viewerParam: string): string {
  check(alias, viewerParam);
  return `(${alias}.author_id = ${viewerParam})`;
}

export function authoredMomentSql(alias: string, viewerParam: string): string {
  check(alias, viewerParam);
  return `(${alias}.author_id = ${viewerParam})`;
}
