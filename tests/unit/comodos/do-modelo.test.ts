import {
  discoDoModelo,
  filmesDoModelo,
  livrosDoModelo,
} from "components/comodos/doModelo";
import type { ShelfBook, ShelfFilm } from "models/shelf";

test("a disc from the model keeps its moment, says when it came in and points to that day", () => {
  const object = discoDoModelo({
    momentId: "00000001-1111-4111-8111-111111111111",
    title: "Clube da Esquina",
    artist: "Milton Nascimento e Lô Borges",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
    // 01:14 em UTC ainda é dia 4 em São Paulo.
    addedAt: new Date("2026-12-05T01:14:00.000Z"),
  });
  expect(object).toEqual({
    id: "00000001-1111-4111-8111-111111111111",
    title: "Clube da Esquina",
    by: "Milton Nascimento e Lô Borges",
    coverUrl: "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
    addedLabel: "4 de dezembro de 2026",
    dayHref: "/diario?dia=2026-12-04",
  });
});

const book = (n: number, status: ShelfBook["status"]): ShelfBook => ({
  momentId: `0000000${n}-1111-4111-8111-111111111111`,
  itemId: `0000000${n}-2222-4222-8222-222222222222`,
  title: `Livro ${n}`,
  author: n === 1 ? null : `Autoria ${n}`,
  year: n === 1 ? null : 2019,
  coverUrl: n === 1 ? null : `https://covers.openlibrary.org/b/id/${n}-L.jpg`,
  status,
  rating: n === 2 ? 4.5 : null,
  addedAt: new Date("2026-12-05T01:14:00.000Z"),
});

test("books go to the shelves Lendo, Lidos and Quero ler, in that order", () => {
  const objects = livrosDoModelo([
    book(1, "want"),
    book(2, "done"),
    book(3, "doing"),
    book(4, "again"),
  ]);
  expect(objects.map((o) => [o.title, o.group])).toEqual([
    ["Livro 3", "Lendo"],
    ["Livro 2", "Lidos"],
    ["Livro 4", "Lidos"],
    ["Livro 1", "Quero ler"],
  ]);
});

test("a book keeps its item, rating and year, and an unknown author stays empty", () => {
  const [known, unknown] = livrosDoModelo([book(1, "want"), book(2, "done")]);
  expect(unknown).toMatchObject({
    id: "00000001-2222-4222-8222-222222222222",
    by: null,
    year: null,
    coverUrl: null,
    dayHref: "/diario?dia=2026-12-04",
  });
  expect(known).toMatchObject({ by: "Autoria 2", year: 2019, rating: 4.5 });
});

test("each book says its status in words, and rereading is a status of its own", () => {
  const objects = livrosDoModelo([
    book(1, "want"),
    book(2, "doing"),
    book(3, "done"),
    book(4, "again"),
  ]);
  expect(objects.map((o) => [o.title, o.status])).toEqual([
    ["Livro 2", "Lendo"],
    ["Livro 3", "Li"],
    ["Livro 4", "Reli"],
    ["Livro 1", "Quero ler"],
  ]);
});

const film = (
  n: number,
  status: ShelfFilm["status"],
  kind: ShelfFilm["kind"] = "film",
): ShelfFilm => ({
  momentId: `0000000${n}-1111-4111-8111-111111111111`,
  itemId: `0000000${n}-3333-4333-8333-333333333333`,
  kind,
  title: `Filme ${n}`,
  year: n === 1 ? null : 1998,
  posterUrl: n === 1 ? null : `https://image.tmdb.org/t/p/w342/p${n}.jpg`,
  status,
  rating: n === 2 ? 4 : null,
  addedAt: new Date("2026-12-05T01:14:00.000Z"),
});

test("films go to the aisles Vendo, Vistos and Quero ver, in that order", () => {
  const objects = filmesDoModelo([
    film(1, "want"),
    film(2, "done"),
    film(3, "doing", "series"),
    film(4, "again"),
  ]);
  expect(objects.map((o) => [o.title, o.group, o.status])).toEqual([
    ["Filme 3", "Vendo", "Vendo"],
    ["Filme 2", "Vistos", "Vi"],
    ["Filme 4", "Vistos", "Revi"],
    ["Filme 1", "Quero ver", "Quero ver"],
  ]);
});

test("a film keeps its item, poster, rating and day; a series says it is one", () => {
  const [seen, series, wanted] = filmesDoModelo([
    film(1, "want"),
    film(2, "done"),
    film(3, "done", "series"),
  ]);
  expect(seen).toMatchObject({
    id: "00000002-3333-4333-8333-333333333333",
    by: null,
    year: 1998,
    coverUrl: "https://image.tmdb.org/t/p/w342/p2.jpg",
    rating: 4,
    addedLabel: "4 de dezembro de 2026",
    dayHref: "/diario?dia=2026-12-04",
  });
  expect(series).toMatchObject({ by: "Série", year: 1998 });
  expect(wanted).toMatchObject({ coverUrl: null, year: null });
});
