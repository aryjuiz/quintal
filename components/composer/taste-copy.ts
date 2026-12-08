import type { Comodo } from "lib/comodo";
import type { TasteKind } from "lib/taste";

/** O seletor do livro e o do filme (que também acha séries). */
export type PickerGroup = "book" | "film";

/** O seletor em que uma obra deste tipo aparece. */
export function groupOf(kind: TasteKind): PickerGroup {
  return kind === "book" ? "book" : "film";
}

/** As palavras e o jeito do seletor de cada grupo. */
export type TasteCopy = {
  comodo: Exclude<Comodo, "disco" | "foto">;
  endpoint: string;
  group: string;
  chipLabel: string;
  searchLabel: string;
  placeholder: string;
  creatorLabel: string;
  found: (count: number) => string;
  remove: string;
  use: string;
  change: string;
  /** Tipos que dá para escrever à mão; com mais de um, a pessoa escolhe. */
  manualKinds: readonly TasteKind[];
  /** O aviso que o provedor exige junto da busca e, se houver, o logo dele. */
  attribution?: string;
  attributionLogo?: { src: string; alt: string; width: number; height: number };
};

export const TASTE_COPY: Record<PickerGroup, TasteCopy> = {
  book: {
    comodo: "livro",
    endpoint: "/api/v1/books/search",
    group: "Livro do momento",
    chipLabel: "Livro: ",
    searchLabel: "Buscar livro",
    placeholder: "Título ou nome de quem escreveu",
    creatorLabel: "Quem escreveu (opcional)",
    found: (count) =>
      count === 1 ? "Um livro encontrado." : `${count} livros encontrados.`,
    remove: "Tirar o livro",
    use: "Usar este livro",
    change: "Trocar o livro",
    manualKinds: ["book"],
  },
  film: {
    comodo: "filme",
    endpoint: "/api/v1/films/search",
    group: "Filme ou série do momento",
    chipLabel: "Filme: ",
    searchLabel: "Buscar filme ou série",
    placeholder: "Título do filme ou da série",
    creatorLabel: "Direção (opcional)",
    found: (count) =>
      count === 1 ? "Uma obra encontrada." : `${count} obras encontradas.`,
    remove: "Tirar o filme",
    use: "Usar este título",
    change: "Trocar o filme",
    manualKinds: ["film", "series"],
    // A frase que os termos do TMDB exigem, traduzida. O logo oficial (SVG da
    // página de logos do TMDB, sem script) fica pequeno, com 10 px de altura:
    // os termos pedem que ele seja menos destacado que a marca do Quintal.
    attribution:
      "Este produto usa o TMDB e as APIs do TMDB, mas não é endossado, certificado nem aprovado de outra forma pelo TMDB.",
    attributionLogo: {
      src: "/tmdb-logo.svg",
      alt: "TMDB",
      width: 77,
      height: 10,
    },
  },
};
