import type { TasteStatus } from "lib/taste";
import type { MomentTaste, TasteItem } from "models/moment-data";

/**
 * A escolha do seletor: um item do catálogo (com id) ou um escrito à mão que
 * ainda não foi guardado (id null), com status e nota.
 */
export type TasteChoice = {
  item: TasteItem | (Omit<TasteItem, "id"> & { id: null });
  status: TasteStatus;
  rating: number | null;
};

export function choiceFromTaste(taste: MomentTaste | null): TasteChoice | null {
  return taste ? { ...taste } : null;
}

/**
 * O valor do campo oculto `taste`: vazio sem livro; o id para um item que já
 * existe; o item inteiro para um escrito à mão novo. "Quero" não leva nota.
 */
export function tasteFieldValue(choice: TasteChoice | null): string {
  if (!choice) return "";
  const rating = choice.status === "want" ? null : choice.rating;
  const { item } = choice;
  if (item.id !== null) {
    return JSON.stringify({ itemId: item.id, status: choice.status, rating });
  }
  return JSON.stringify({
    manual: {
      kind: item.kind,
      title: item.title,
      creator: item.creator,
      year: item.year,
    },
    status: choice.status,
    rating,
  });
}
