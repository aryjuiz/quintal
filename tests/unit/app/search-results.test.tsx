import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { SearchResult } from "app/(app)/busca/actions";
import { SearchResults } from "components/search/SearchResults";

const base: SearchResult = {
  id: "11111111-1111-4111-8111-111111111111",
  body: "Bolo de cenoura",
  occurredAt: "2026-10-14T15:00:00.000Z",
  occurredPrecision: "minute",
  occurredTz: "America/Sao_Paulo",
  kind: "thought",
};
const render = (results: SearchResult[]) =>
  renderToString(createElement(SearchResults, { results }));

test("each result opens its moment in the diary and shows who can read it", () => {
  const html = render([base]);
  expect(html).toContain('href="/diario?dia=2026-10-14"');
  expect(html).toContain("Ver no diário");
  expect(html).toContain("Só eu");
  expect(html).not.toContain("Ideia");
});

test("a month-only moment also opens in the diary, on its stored day", () => {
  const html = render([
    {
      ...base,
      occurredAt: "2026-10-01T03:00:00.000Z",
      occurredPrecision: "month",
    },
  ]);
  expect(html).toContain('href="/diario?dia=2026-10-01"');
});

test("an idea is marked as such", () => {
  expect(render([{ ...base, kind: "idea" }])).toContain("Ideia");
});

test("no results explains how the search works, without a count", () => {
  const html = render([]);
  expect(html).toContain("Nada por aqui com essa palavra.");
  expect(html).toContain("Maiúsculas e acentos não contam");
});
