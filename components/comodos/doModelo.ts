import { dayKey, DEFAULT_TZ } from "lib/dates";
import { shelfName, statusLabel } from "lib/taste";
import type { ShelfBook, ShelfDisc, ShelfFilm } from "models/shelf";
import type { ShelfObject } from "./tipos";

const LONG = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: DEFAULT_TZ,
});

/** A ordem das prateleiras na Biblioteca: o que está aberto, o lido, o desejado. */
const ORDEM = ["Lendo", "Lidos", "Quero ler"];

const prateleira = (book: ShelfBook) =>
  ORDEM.indexOf(shelfName("book", book.status));

/** Os livros do modelo nas prateleiras Lendo, Lidos e Quero ler. */
export function livrosDoModelo(books: ShelfBook[]): ShelfObject[] {
  return [...books]
    .sort((a, b) => prateleira(a) - prateleira(b))
    .map((book) => ({
      id: book.itemId,
      title: book.title,
      by: book.author,
      year: book.year,
      coverUrl: book.coverUrl,
      rating: book.rating,
      addedLabel: LONG.format(book.addedAt),
      dayHref: `/diario?dia=${dayKey(book.addedAt, DEFAULT_TZ)}`,
      group: shelfName("book", book.status),
      status: statusLabel("book", book.status),
    }));
}

/** A ordem dos corredores na Locadora, no mesmo jeito da Biblioteca. */
const CORREDORES = ["Vendo", "Vistos", "Quero ver"];

const corredor = (film: ShelfFilm) =>
  CORREDORES.indexOf(shelfName(film.kind, film.status));

/**
 * Os filmes e as séries do modelo nos corredores Vendo, Vistos e Quero ver.
 * Sem direção no modelo, a série se diz série no lugar da autoria.
 */
export function filmesDoModelo(films: ShelfFilm[]): ShelfObject[] {
  return [...films]
    .sort((a, b) => corredor(a) - corredor(b))
    .map((film) => ({
      id: film.itemId,
      title: film.title,
      by: film.kind === "series" ? "Série" : null,
      year: film.year,
      coverUrl: film.posterUrl,
      rating: film.rating,
      addedLabel: LONG.format(film.addedAt),
      dayHref: `/diario?dia=${dayKey(film.addedAt, DEFAULT_TZ)}`,
      group: shelfName(film.kind, film.status),
      status: statusLabel(film.kind, film.status),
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
