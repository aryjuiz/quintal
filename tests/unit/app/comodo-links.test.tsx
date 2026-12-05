import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { ComodoLinks } from "components/comodo/ComodoLinks";
import type { Comodo } from "lib/comodo";

const render = (current: Comodo) =>
  renderToString(createElement(ComodoLinks, { current }));

test("is a nav named after the rooms, with the four rooms in order", () => {
  const html = render("livro");
  expect(html).toContain('<nav aria-label="Seus cômodos"');
  const labels = [...html.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
  expect(labels).toEqual(["Biblioteca", "Locadora", "Discoteca", "Varal"]);
});

test("links each room to its page", () => {
  const html = render("livro");
  for (const slug of ["biblioteca", "locadora", "discoteca", "varal"]) {
    expect(html).toContain(`href="/comodos/${slug}"`);
  }
});

test("carries each room color next to its text label", () => {
  const html = render("livro");
  expect(html).toContain("--cor:var(--comodo-livro)");
  expect(html).toContain("--cor:var(--comodo-filme)");
  expect(html).toContain("--cor:var(--comodo-disco)");
  expect(html).toContain("--cor:var(--comodo-foto)");
});

test("marks only the current room with aria-current", () => {
  const html = render("filme");
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toMatch(/<a [^>]*aria-current="page"[^>]*>Locadora<\/a>/);
});
