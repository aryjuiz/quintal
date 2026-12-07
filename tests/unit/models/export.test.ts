import { exportFilename, momentToMarkdown } from "models/export";
import type { Moment } from "models/moment-data";

const base: Moment = {
  id: "6f1c1f9e-0000-4000-8000-000000000000",
  authorId: "u1",
  kind: "thought",
  body: "---\nfoo: bar\n<script>x</script>",
  occurredAt: new Date("2026-12-03T10:12:00Z"),
  occurredTz: "America/Sao_Paulo",
  occurredPrecision: "minute",
  song: null,
  taste: null,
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
