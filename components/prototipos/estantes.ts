// Os dados fixos dos protótipos do jeito que os Cômodos reais desenham.
// Pôsteres da Wikipédia só valem aqui (obstáculo 18): no app, a capa vem do registro.

import {
  formatWhen,
  itunesArtworkUrl,
  wikipediaPtFileUrl,
} from "components/comodos/formato";
import { filmesDoModelo } from "components/comodos/doModelo";
import type { ShelfObject } from "components/comodos/tipos";
import type { TasteStatus } from "lib/taste";
import type { ShelfFilm } from "models/shelf";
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

// O que cada fita diz no protótipo: a Locadora real separa por status, não
// por gênero, e o modelo não tem direção nem trecho do registro.
const STATUS_FILME: Record<string, TasteStatus> = {
  "central-do-brasil": "again",
  "auto-da-compadecida": "again",
  "o-som-ao-redor": "want",
  "eu-tu-eles": "want",
};

const filmesFixos: ShelfFilm[] = films.map((film) => {
  const status = STATUS_FILME[film.id] ?? "done";
  return {
    momentId: film.id,
    itemId: film.id,
    kind: "film",
    title: film.title,
    year: film.year,
    posterUrl: wikipediaPtFileUrl(film.poster),
    status,
    rating: status === "want" ? null : film.rating,
    addedAt: new Date(`${film.watched.date}T15:00:00Z`),
  };
});

// Uma série sem pôster, para a capa tipográfica e o corredor Vendo.
const serieSemPoster: ShelfFilm = {
  momentId: "cidade-dos-homens",
  itemId: "cidade-dos-homens",
  kind: "series",
  title: "Cidade dos Homens",
  year: 2002,
  posterUrl: null,
  status: "doing",
  rating: null,
  addedAt: new Date("2026-12-06T15:00:00Z"),
};

/** Pelo mesmo adaptador da página real, sem o link para o diário. */
export const filmes: ShelfObject[] = filmesDoModelo([
  serieSemPoster,
  ...filmesFixos,
]).map((film) => ({
  ...film,
  dayHref: undefined,
  credit: film.coverUrl
    ? "Pôster: Wikipédia, uso restrito a este protótipo."
    : undefined,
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
