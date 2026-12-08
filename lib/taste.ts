import { ValidationError } from "infra/errors";
import type { Comodo } from "lib/comodo";

// Regras puras dos gostos (livros, filmes e séries): status, nota,
// capas aceitas e o item escrito à mão. O servidor confere com elas o que
// chega, e o composer avisa antes de enviar.

export type TasteKind = "book" | "film" | "series";
export type TasteStatus = "want" | "doing" | "done" | "again";

export const TASTE_STATUSES: Record<TasteKind, readonly TasteStatus[]> = {
  book: ["want", "doing", "done", "again"],
  film: ["want", "done", "again"],
  series: ["want", "doing", "done", "again"],
};

const LABELS: Record<TasteKind, Record<TasteStatus, string>> = {
  book: { want: "Quero ler", doing: "Lendo", done: "Li", again: "Reli" },
  film: { want: "Quero ver", doing: "Vendo", done: "Vi", again: "Revi" },
  series: { want: "Quero ver", doing: "Vendo", done: "Vi", again: "Revi" },
};

const SHELVES: Record<TasteKind, Record<TasteStatus, string>> = {
  book: { want: "Quero ler", doing: "Lendo", done: "Lidos", again: "Lidos" },
  film: { want: "Quero ver", doing: "Vendo", done: "Vistos", again: "Vistos" },
  series: {
    want: "Quero ver",
    doing: "Vendo",
    done: "Vistos",
    again: "Vistos",
  },
};

const COMODO: Record<TasteKind, Exclude<Comodo, "foto" | "disco">> = {
  book: "livro",
  film: "filme",
  series: "filme",
};

/** "A nota fica para depois de ler" (ou de ver): "quero" não tem nota. */
export function ratingLater(kind: TasteKind): string {
  return `A nota fica para depois de ${kind === "book" ? "ler" : "ver"}.`;
}

/** "Quero ler", "Lendo", "Li", "Reli". */
export function statusLabel(kind: TasteKind, status: TasteStatus): string {
  return LABELS[kind][status];
}

/** A prateleira do cômodo: ler e reler dão na mesma, "Lidos" ("Vistos"). */
export function shelfName(kind: TasteKind, status: TasteStatus): string {
  return SHELVES[kind][status];
}

export function tasteComodo(
  kind: TasteKind,
): Exclude<Comodo, "foto" | "disco"> {
  return COMODO[kind];
}

export function isTasteStatus(
  kind: TasteKind,
  value: unknown,
): value is TasteStatus {
  return (
    typeof value === "string" &&
    (TASTE_STATUSES[kind] as readonly string[]).includes(value)
  );
}

/**
 * A nota da pessoa (½ a 5 estrelas, de meia em meia) em meias estrelas, como
 * o banco guarda (1 a 10). Ausente é null; o resto é Nota inválida.
 */
export function halvesFromRating(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ValidationError({ message: "Nota inválida." });
  }
  const halves = value * 2;
  if (!Number.isInteger(halves) || halves < 1 || halves > 10) {
    throw new ValidationError({ message: "Nota inválida." });
  }
  return halves;
}

export function ratingFromHalves(halves: number | null): number | null {
  return halves === null ? null : halves / 2;
}

/** Título e autor escritos à mão: de 1 a 200 caracteres. */
export const TASTE_TEXT_MAX = 200;
const YEAR_MAX = 2100;

/**
 * Capas do Open Library pelo id da capa e pôsteres do TMDB em w342, os
 * mesmos endereços do `next/image`.
 */
const SAFE_COVERS = [
  /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d{1,12}-[SML]\.jpg$/,
  /^https:\/\/image\.tmdb\.org\/t\/p\/w342\/[A-Za-z0-9]{1,64}\.(jpg|png)$/,
];

export function isSafeCoverUrl(value: unknown): value is string {
  return typeof value === "string" && SAFE_COVERS.some((re) => re.test(value));
}

export type ManualTaste = {
  title: string;
  creator: string | null;
  year: number | null;
};

const length = (text: string) => Array.from(text).length;

/**
 * O livro ou filme escrito à mão no composer, quando a busca não acha ou está fora do
 * ar. O servidor confere o mesmo (parseTasteInput).
 */
export function manualTaste(
  input: { title: string; creator: string; year: string },
  kind: TasteKind = "book",
): { item: ManualTaste } | { error: string } {
  const title = input.title.trim();
  const creator = input.creator.trim();
  const year = input.year.trim();
  if (title === "") {
    return {
      error:
        kind === "book"
          ? "Escreva o título do livro."
          : "Escreva o título do filme ou da série.",
    };
  }
  if (length(title) > TASTE_TEXT_MAX || length(creator) > TASTE_TEXT_MAX) {
    return {
      error:
        kind === "book"
          ? "Use até 200 caracteres no título e no autor."
          : "Use até 200 caracteres no título e na direção.",
    };
  }
  let yearNumber: number | null = null;
  if (year !== "") {
    yearNumber = /^\d{1,4}$/.test(year) ? Number(year) : Number.NaN;
    if (!(yearNumber >= 1 && yearNumber <= YEAR_MAX)) {
      return { error: "Escreva o ano com algarismos, como 1998." };
    }
  }
  return {
    item: { title, creator: creator === "" ? null : creator, year: yearNumber },
  };
}

/** Uma obra como o provedor devolve, antes de entrar no catálogo. */
export type CatalogEntry = {
  kind: TasteKind;
  provider: "openlibrary" | "tmdb";
  externalId: string;
  title: string;
  creator: string | null;
  year: number | null;
  coverUrl: string | null;
  snapshot: Record<string, unknown>;
};
