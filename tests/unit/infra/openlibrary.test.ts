import { ServiceError } from "infra/errors";
import { searchOpenLibrary } from "infra/taste/openlibrary";
import fixture from "tests/fixtures/openlibrary-search.json";

beforeEach(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("maps works to catalog entries; covers by id, books without a cover keep null", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json(fixture));
  const entries = await searchOpenLibrary("grande sertão", fetchImpl);
  expect(entries).toEqual([
    {
      kind: "book",
      provider: "openlibrary",
      externalId: "OL1756937W",
      title: "Grande sertão",
      creator: "João Guimarães Rosa",
      year: 1956,
      coverUrl: "https://covers.openlibrary.org/b/id/13909068-M.jpg",
      snapshot: { authors: ["João Guimarães Rosa"], coverId: 13909068 },
    },
    {
      kind: "book",
      provider: "openlibrary",
      externalId: "OL8997211W",
      title: "The devil to pay in the backlands",
      creator: "João Guimarães Rosa, Outra Pessoa",
      year: 1963,
      coverUrl: null,
      snapshot: {
        authors: ["João Guimarães Rosa", "Outra Pessoa"],
        coverId: null,
      },
    },
    {
      kind: "book",
      provider: "openlibrary",
      externalId: "OL3W",
      title: "Sem autor nem ano",
      creator: null,
      year: null,
      coverUrl: null,
      snapshot: { authors: [], coverId: null },
    },
  ]);
  const url = new URL(fetchImpl.mock.calls[0][0]);
  expect(url.origin + url.pathname).toBe("https://openlibrary.org/search.json");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    q: "grande sertão",
    fields: "key,title,author_name,first_publish_year,cover_i",
    limit: "8",
  });
});

test("a failing provider becomes a ServiceError", async () => {
  await expect(
    searchOpenLibrary(
      "x",
      jest.fn().mockResolvedValue(new Response("", { status: 503 })),
    ),
  ).rejects.toBeInstanceOf(ServiceError);
  await expect(
    searchOpenLibrary("x", jest.fn().mockRejectedValue(new TypeError("down"))),
  ).rejects.toBeInstanceOf(ServiceError);
});

test("an answer without docs is a ServiceError", async () => {
  await expect(
    searchOpenLibrary("x", jest.fn().mockResolvedValue(Response.json({}))),
  ).rejects.toBeInstanceOf(ServiceError);
});

test("titles and authors come back in NFC, even when the provider decomposes accents", async () => {
  const decomposed = "João Guimarães Rosa".normalize("NFD");
  const fetchImpl = jest.fn().mockResolvedValue(
    Response.json({
      docs: [
        {
          key: "/works/OL1W",
          title: "Grande sertão".normalize("NFD"),
          author_name: [decomposed],
        },
      ],
    }),
  );
  const [entry] = await searchOpenLibrary("x", fetchImpl);
  expect(entry.title).toBe("Grande sertão".normalize("NFC"));
  expect(entry.creator).toBe("João Guimarães Rosa".normalize("NFC"));
  expect(entry.snapshot.authors).toEqual([
    "João Guimarães Rosa".normalize("NFC"),
  ]);
});
