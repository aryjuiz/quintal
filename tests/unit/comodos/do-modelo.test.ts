import { discoDoModelo, livrosDoModelo } from "components/comodos/doModelo";
import type { ShelfBook } from "models/shelf";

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
