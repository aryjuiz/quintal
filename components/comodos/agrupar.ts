import type { ShelfObject } from "./tipos";

/**
 * Os objetos por corredor ou prateleira, na ordem em que aparecem. Sem
 * grupo nenhum, fica um grupo só, sem nome.
 */
export function agrupar(
  items: ShelfObject[],
): [string | null, ShelfObject[]][] {
  const groups = new Map<string | null, ShelfObject[]>();
  for (const item of items) {
    const key = item.group ?? null;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups];
}
