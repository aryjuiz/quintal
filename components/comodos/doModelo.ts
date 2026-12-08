import { dayKey, DEFAULT_TZ } from "lib/dates";
import type { ShelfDisc } from "models/shelf";
import type { ShelfObject } from "./tipos";

const LONG = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: DEFAULT_TZ,
});

/**
 * Um livro como `listShelfBooks` devolve (PR #8 da M2). Quando o tipo
 * entrar na main, este passa a ser o `ShelfBook` de models/shelf.
 */
export type LivroDoModelo = {
  momentId: string;
  itemId: string;
  title: string;
  author: string | null;
  year: number | null;
  coverUrl: string | null;
  status: "want" | "doing" | "done" | "again";
  rating: number | null;
  addedAt: Date;
};

/** A prateleira de cada estado, na ordem da estante (o shelfName da M2). */
const PRATELEIRAS = [
  { name: "Lendo", status: ["doing"] },
  { name: "Lidos", status: ["done", "again"] },
  { name: "Quero ler", status: ["want"] },
] as const;

const prateleira = (status: LivroDoModelo["status"]) =>
  PRATELEIRAS.findIndex((shelf) =>
    (shelf.status as readonly string[]).includes(status),
  );

/** Os livros do modelo nas prateleiras Lendo, Lidos e Quero ler. */
export function livrosDoModelo(books: LivroDoModelo[]): ShelfObject[] {
  return [...books]
    .sort((a, b) => prateleira(a.status) - prateleira(b.status))
    .map((book) => ({
      id: book.itemId,
      title: book.title,
      by: book.author,
      year: book.year,
      coverUrl: book.coverUrl,
      rating: book.rating,
      addedLabel: LONG.format(book.addedAt),
      dayHref: `/diario?dia=${dayKey(book.addedAt, DEFAULT_TZ)}`,
      group: PRATELEIRAS[prateleira(book.status)].name,
    }));
}

/** Um disco do modelo do jeito que a Discoteca desenha. */
export function discoDoModelo(disc: ShelfDisc): ShelfObject {
  return {
    id: disc.momentId,
    title: disc.title,
    by: disc.artist,
    coverUrl: disc.artworkUrl,
    addedLabel: LONG.format(disc.addedAt),
    dayHref: `/diario?dia=${dayKey(disc.addedAt, DEFAULT_TZ)}`,
  };
}
