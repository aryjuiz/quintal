// Os dados fixos dos protótipos do jeito que os Cômodos reais desenham.
// Pôsteres da Wikipédia só valem aqui (obstáculo 18): no app, a capa vem do registro.

import {
  formatWhen,
  itunesArtworkUrl,
  wikipediaPtFileUrl,
} from "components/comodos/formato";
import type { ShelfObject } from "components/comodos/tipos";
import { books, coverUrl, type ShelfStatus } from "./biblioteca/data";
import { albums } from "./discoteca/data";
import { films } from "./locadora/data";

export const discos: ShelfObject[] = albums.map((album) => ({
  id: album.id,
  title: album.title,
  by: album.artist,
  year: album.year,
  coverUrl: itunesArtworkUrl(album.artwork, 400),
  addedLabel: formatWhen(album.listened),
  note: album.note,
  credit: "Capa: iTunes Search API (Apple).",
}));

export const filmes: ShelfObject[] = films.map((film) => ({
  id: film.id,
  title: film.title,
  by: film.director,
  year: film.year,
  coverUrl: wikipediaPtFileUrl(film.poster),
  addedLabel: formatWhen(film.watched),
  rating: film.rating,
  note: film.note,
  group: film.genre,
  credit: "Pôster: Wikipédia, uso restrito a este protótipo.",
}));

const PRATELEIRA: Record<ShelfStatus, string> = {
  lendo: "Lendo",
  li: "Lidos",
  quero: "Quero ler",
};
const ORDEM: ShelfStatus[] = ["lendo", "li", "quero"];
const ESTADO: Record<ShelfStatus, string> = {
  lendo: "Lendo",
  li: "Li",
  quero: "Quero ler",
};

// A edição do Open Library vem em espanhol (obstáculo 5): no protótipo, ela
// mostra a capa tipográfica de quem chega sem imagem.
const SEM_CAPA = new Set(["cem-anos"]);

export const livros: ShelfObject[] = [...books]
  .sort((a, b) => ORDEM.indexOf(a.status) - ORDEM.indexOf(b.status))
  .map((book) => ({
    id: book.id,
    title: book.title,
    by: book.author,
    coverUrl: SEM_CAPA.has(book.id) ? null : coverUrl(book.coverId),
    addedLabel: book.readOn,
    rating: book.rating,
    note: book.note,
    group: PRATELEIRA[book.status],
    status: ESTADO[book.status],
    credit: "Capa: Open Library.",
  }));
