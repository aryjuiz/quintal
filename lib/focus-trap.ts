/**
 * Para onde vai o foco quando Tab ou Shift+Tab chegaria à borda de uma folha
 * que se comporta como diálogo: devolve o índice de destino, ou null quando
 * o navegador pode seguir a ordem natural.
 */
export function wrapFocus(
  index: number,
  count: number,
  backwards: boolean,
): number | null {
  if (count === 0) return null;
  if (index === -1) return backwards ? count - 1 : 0;
  if (backwards && index === 0) return count - 1;
  if (!backwards && index === count - 1) return 0;
  return null;
}
