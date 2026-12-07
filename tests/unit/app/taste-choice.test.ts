import {
  choiceFromTaste,
  tasteFieldValue,
} from "components/composer/taste-choice";

const item = {
  id: "11111111-1111-4111-8111-111111111111",
  kind: "book" as const,
  provider: "openlibrary" as const,
  title: "Grande sertão",
  creator: "João Guimarães Rosa",
  year: 1956,
  coverUrl: null,
};

test("a catalog book goes by id, with status and rating", () => {
  expect(
    JSON.parse(tasteFieldValue({ item, status: "done", rating: 4.5 })),
  ).toEqual({ itemId: item.id, status: "done", rating: 4.5 });
});

test("a new hand-written book goes whole; wanting drops the rating", () => {
  expect(
    JSON.parse(
      tasteFieldValue({
        item: { ...item, id: null, provider: "manual", creator: null },
        status: "want",
        rating: 3,
      }),
    ),
  ).toEqual({
    manual: { kind: "book", title: "Grande sertão", creator: null, year: 1956 },
    status: "want",
    rating: null,
  });
});

test("no choice is an empty field, which takes the book off when editing", () => {
  expect(tasteFieldValue(null)).toBe("");
});

test("editing starts from the moment's taste", () => {
  expect(choiceFromTaste(null)).toBeNull();
  expect(choiceFromTaste({ item, status: "again", rating: null })).toEqual({
    item,
    status: "again",
    rating: null,
  });
});
