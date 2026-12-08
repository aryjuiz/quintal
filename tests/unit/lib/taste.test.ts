import {
  halvesFromRating,
  isSafeCoverUrl,
  manualTaste,
  ratingFromHalves,
  shelfName,
  statusLabel,
  TASTE_STATUSES,
  tasteComodo,
  ratingLater,
} from "lib/taste";

test("a book can be wanted, in progress, read and reread", () => {
  expect(TASTE_STATUSES.book).toEqual(["want", "doing", "done", "again"]);
  expect(TASTE_STATUSES.book.map((s) => statusLabel("book", s))).toEqual([
    "Quero ler",
    "Lendo",
    "Li",
    "Reli",
  ]);
});

test("read and reread share the same shelf", () => {
  expect(shelfName("book", "want")).toBe("Quero ler");
  expect(shelfName("book", "doing")).toBe("Lendo");
  expect(shelfName("book", "done")).toBe("Lidos");
  expect(shelfName("book", "again")).toBe("Lidos");
});

test("ratings go from half a star to five, in half steps", () => {
  expect(halvesFromRating(0.5)).toBe(1);
  expect(halvesFromRating(4.5)).toBe(9);
  expect(halvesFromRating(5)).toBe(10);
  expect(halvesFromRating(null)).toBeNull();
  expect(halvesFromRating(undefined)).toBeNull();
  for (const bad of [0, -1, 5.5, 3.2, Number.NaN, "4", Infinity]) {
    expect(() => halvesFromRating(bad)).toThrow("Nota inválida.");
  }
  expect(ratingFromHalves(9)).toBe(4.5);
  expect(ratingFromHalves(null)).toBeNull();
});

test("covers only from Open Library, by cover id, without a query string", () => {
  expect(isSafeCoverUrl("https://covers.openlibrary.org/b/id/123-M.jpg")).toBe(
    true,
  );
  for (const bad of [
    "http://covers.openlibrary.org/b/id/123-M.jpg",
    "https://covers.openlibrary.org/b/id/123-M.jpg?default=false",
    "https://covers.openlibrary.org/b/isbn/123-M.jpg",
    "https://evil.example/b/id/123-M.jpg",
    "https://covers.openlibrary.org.evil.example/b/id/123-M.jpg",
    123,
    null,
  ]) {
    expect(isSafeCoverUrl(bad)).toBe(false);
  }
});

describe("a book written by hand", () => {
  test("needs a title; the author and the year are optional", () => {
    expect(manualTaste({ title: "  ", creator: "", year: "" })).toEqual({
      error: "Escreva o título do livro.",
    });
    expect(
      manualTaste({ title: " Caderno de rua ", creator: "", year: "" }),
    ).toEqual({ item: { title: "Caderno de rua", creator: null, year: null } });
    expect(
      manualTaste({ title: "Caderno", creator: " Ana ", year: " 1998 " }),
    ).toEqual({ item: { title: "Caderno", creator: "Ana", year: 1998 } });
  });

  test("the year is a whole number up to 2100; texts up to 200 characters", () => {
    for (const year of ["98a", "0", "2101", "1998.5", "-3"]) {
      expect(manualTaste({ title: "X", creator: "", year })).toEqual({
        error: "Escreva o ano com algarismos, como 1998.",
      });
    }
    expect(
      manualTaste({ title: "x".repeat(201), creator: "", year: "" }),
    ).toEqual({ error: "Use até 200 caracteres no título e no autor." });
  });
});

describe("films and series", () => {
  test("a film is wanted, seen or seen again; a series can also be in progress", () => {
    expect(TASTE_STATUSES.film).toEqual(["want", "done", "again"]);
    expect(TASTE_STATUSES.series).toEqual(["want", "doing", "done", "again"]);
    expect(TASTE_STATUSES.film.map((s) => statusLabel("film", s))).toEqual([
      "Quero ver",
      "Vi",
      "Revi",
    ]);
    expect(statusLabel("series", "doing")).toBe("Vendo");
  });

  test("both live in the Locadora, on the same shelves", () => {
    expect(tasteComodo("film")).toBe("filme");
    expect(tasteComodo("series")).toBe("filme");
    expect(shelfName("film", "again")).toBe("Vistos");
    expect(shelfName("series", "doing")).toBe("Vendo");
    expect(shelfName("film", "want")).toBe("Quero ver");
  });

  test("posters only from the TMDB image CDN, at w342, without a query string", () => {
    expect(isSafeCoverUrl("https://image.tmdb.org/t/p/w342/abc123.jpg")).toBe(
      true,
    );
    for (const bad of [
      "https://image.tmdb.org/t/p/original/abc123.jpg",
      "https://image.tmdb.org/t/p/w342/abc123.jpg?x=1",
      "https://image.tmdb.org/t/p/w342/../x.jpg",
      "http://image.tmdb.org/t/p/w342/abc123.jpg",
    ]) {
      expect(isSafeCoverUrl(bad)).toBe(false);
    }
  });

  test("a film written by hand asks for the film's title", () => {
    expect(manualTaste({ title: "", creator: "", year: "" }, "film")).toEqual({
      error: "Escreva o título do filme ou da série.",
    });
  });

  test("wanting is rated after reading or after watching", () => {
    expect(ratingLater("book")).toBe("A nota fica para depois de ler.");
    expect(ratingLater("series")).toBe("A nota fica para depois de ver.");
  });
});
