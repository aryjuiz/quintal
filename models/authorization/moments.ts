/**
 * O único lugar que decide quem vê e quem mexe num momento.
 *
 * - `visibleMomentSql`: quem pode LER. Na M1, só o autor e só o que não foi
 *   apagado. A M3 acrescenta aqui as concessões (círculo, pessoas, comunidade,
 *   link secreto), e só aqui.
 * - `authoredMomentSql`: quem pode ESCREVER (editar, apagar, restaurar). Só o
 *   autor, apagado ou não; cada escrita junta `deleted_at IS NULL` quando
 *   precisa. Concessões de leitura nunca dão escrita.
 *
 * Os dois devolvem um trecho de SQL para o WHERE. O `alias` e o parâmetro
 * (`$n`, com o `viewer.id` no valor) são conferidos para que nada de fora
 * entre no texto da consulta.
 */

const ALIAS = /^[a-z_]+$/;
const PARAM = /^\$\d+$/;

function check(alias: string, viewerParam: string): void {
  if (!ALIAS.test(alias)) throw new Error("Alias de tabela inválido.");
  if (!PARAM.test(viewerParam)) throw new Error("Parâmetro inválido.");
}

export function visibleMomentSql(alias: string, viewerParam: string): string {
  check(alias, viewerParam);
  return `(${alias}.deleted_at IS NULL AND ${alias}.author_id = ${viewerParam})`;
}

export function authoredMomentSql(alias: string, viewerParam: string): string {
  check(alias, viewerParam);
  return `(${alias}.author_id = ${viewerParam})`;
}
