import { exportFilename, momentToJson, momentToMarkdown } from "models/export";
import type { Moment } from "models/moment-data";

const base: Moment = {
  id: "6f1c1f9e-0000-4000-8000-000000000000",
  authorId: "u1",
  author: { id: "u1", name: "Ana", username: "ana" },
  kind: "thought",
  body: "---\nfoo: bar\n<script>x</script>",
  occurredAt: new Date("2026-12-03T10:12:00Z"),
  occurredTz: "America/Sao_Paulo",
  occurredPrecision: "minute",
  song: null,
  taste: null,
  place: null,
  media: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("hostile text stays literal after the front matter", () => {
  const markdown = momentToMarkdown(base);
  const [, frontMatter, ...rest] = markdown.split("---\n");
  expect(frontMatter).toContain('id: "6f1c1f9e-0000-4000-8000-000000000000"');
  expect(frontMatter).toContain('quando: "2026-12-03T07:12:00-03:00"');
  expect(frontMatter).toContain('tipo: "pensamento"');
  expect(frontMatter).toContain("musica: null");
  expect(markdown.endsWith("---\nfoo: bar\n<script>x</script>\n")).toBe(true);
  expect(rest.length).toBeGreaterThan(0);
});

test("writes idea kind, precision, zone and song as JSON values", () => {
  const markdown = momentToMarkdown({
    ...base,
    kind: "idea",
    occurredPrecision: "month",
    occurredTz: "America/Sao_Paulo",
    song: {
      provider: "manual",
      providerId: null,
      title: 'Aquarela "do Brasil"',
      artist: "Alguém",
      album: null,
      artworkUrl: null,
      url: null,
    },
  });
  expect(markdown).toContain('tipo: "ideia"');
  expect(markdown).toContain('precisao: "mês"');
  expect(markdown).toContain('fuso: "America/Sao_Paulo"');
  expect(markdown).toContain('musica: "Aquarela \\"do Brasil\\" — Alguém"');
});

test("the offset follows the moment's own zone, including DST", () => {
  const summer = momentToMarkdown({
    ...base,
    occurredAt: new Date("2019-01-01T12:00:00Z"),
  });
  expect(summer).toContain('quando: "2019-01-01T10:00:00-02:00"');
  const tokyo = momentToMarkdown({ ...base, occurredTz: "Asia/Tokyo" });
  expect(tokyo).toContain('quando: "2026-12-03T19:12:00+09:00"');
});

test("the file name uses the São Paulo date", () => {
  expect(exportFilename(new Date("2026-12-04T02:30:00Z"))).toBe(
    "quintal-2026-12-03.zip",
  );
});

describe("a moment with a book", () => {
  const withBook: Moment = {
    ...base,
    taste: {
      item: {
        id: "7a000000-0000-4000-8000-000000000000",
        kind: "book",
        provider: "openlibrary",
        title: "Grande sertão",
        creator: "João Guimarães Rosa",
        year: 1956,
        coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
      },
      status: "again",
      rating: 4.5,
    },
  };

  test("the front matter names the book, its status and the rating", () => {
    const markdown = momentToMarkdown(withBook);
    expect(markdown).toContain('livro: "Grande sertão — João Guimarães Rosa"');
    expect(markdown).toContain('status: "Reli"');
    expect(markdown).toContain("nota: 4.5");
    const without = momentToMarkdown(base);
    expect(without).toContain("livro: null");
    expect(without).toContain("status: null");
    expect(without).toContain("nota: null");
  });

  test("the JSON keeps the whole book, a hand-written one without author too", () => {
    expect(momentToJson(withBook).livro).toEqual({
      titulo: "Grande sertão",
      autor: "João Guimarães Rosa",
      ano: 1956,
      fonte: "openlibrary",
      status: "Reli",
      nota: 4.5,
    });
    const manual = momentToMarkdown({
      ...withBook,
      taste: {
        ...withBook.taste!,
        item: { ...withBook.taste!.item, provider: "manual", creator: null },
      },
    });
    expect(manual).toContain('livro: "Grande sertão"');
    expect(momentToJson(base).livro).toBeNull();
  });
});

test("a series goes under filme, with its kind; the book line stays null", () => {
  const withSeries: Moment = {
    ...base,
    taste: {
      item: {
        id: "7b000000-0000-4000-8000-000000000000",
        kind: "series",
        provider: "tmdb",
        title: "Cidade dos Homens",
        creator: null,
        year: 2002,
        coverUrl: null,
      },
      status: "doing",
      rating: null,
    },
  };
  const markdown = momentToMarkdown(withSeries);
  expect(markdown).toContain("livro: null");
  expect(markdown).toContain('filme: "Cidade dos Homens"');
  expect(markdown).toContain('status: "Vendo"');
  const json = momentToJson(withSeries);
  expect(json.livro).toBeNull();
  expect(json.filme).toEqual({
    tipo: "série",
    titulo: "Cidade dos Homens",
    direcao: null,
    ano: 2002,
    fonte: "tmdb",
    status: "Vendo",
    nota: null,
  });
  expect(momentToMarkdown(base)).toContain("filme: null");
});
