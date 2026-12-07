import {
  halvesFromRating,
  isSafeCoverUrl,
  manualTaste,
  ratingFromHalves,
  shelfName,
  statusLabel,
  TASTE_STATUSES,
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
