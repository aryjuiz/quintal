import type { TasteKind } from "lib/taste";

/** As palavras do seletor de cada tipo de obra. */
export type TasteCopy = {
  endpoint: string;
  group: string;
  searchLabel: string;
  placeholder: string;
  creatorLabel: string;
  found: (count: number) => string;
  remove: string;
  use: string;
  change: string;
  ratingAfter: string;
};

export const TASTE_COPY: Record<TasteKind, TasteCopy> = {
  book: {
    endpoint: "/api/v1/books/search",
    group: "Livro do momento",
    searchLabel: "Buscar livro",
    placeholder: "Título ou nome de quem escreveu",
    creatorLabel: "Quem escreveu (opcional)",
    found: (count) =>
      count === 1 ? "Um livro encontrado." : `${count} livros encontrados.`,
    remove: "Tirar o livro",
    use: "Usar este livro",
    change: "Trocar o livro",
    ratingAfter: "A nota fica para depois de ler.",
  },
};
