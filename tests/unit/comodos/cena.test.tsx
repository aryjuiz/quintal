import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { ShelfObject } from "components/comodos/tipos";
import {
  BibliotecaViva,
  DiscotecaViva,
  LocadoraViva,
} from "components/comodos/luz/Estantes";

const item = (n: number): ShelfObject => ({
  id: `0000000${n}-1111-4111-8111-111111111111`,
  title: `Obra ${n}`,
  by: `Autoria ${n}`,
  coverUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  addedLabel: "4 de dezembro de 2026",
  dayHref: "/diario?dia=2026-12-04",
});
const obras = (quantas: number) =>
  Array.from({ length: quantas }, (_, i) => item(i + 1));

const biblioteca = (props: { luzInicial?: "dia" } = {}) =>
  renderToString(createElement(BibliotecaViva, { books: obras(4), ...props }));

describe("a luz da estante", () => {
  test("starts on the room's first light at the default level", () => {
    const html = biblioteca();
    expect(html).toContain('data-luz="abajur"');
    expect(html).toMatch(/style="[^"]*--nivel:\s?0\.6/);
  });

  test("a day start has no light and a disabled slider", () => {
    const html = biblioteca({ luzInicial: "dia" });
    expect(html).toContain('data-luz="dia"');
    expect(html).toMatch(/<input[^>]*type="range"[^>]*disabled/);
  });

  test("the light radios are named and the group has a legend", () => {
    const html = biblioteca();
    expect(html).toMatch(/<legend[^>]*>Luz da (<!-- -->)?Biblioteca<\/legend>/);
    for (const nome of ["Abajur", "Vela", "Dia"]) {
      expect(html).toMatch(new RegExp(`</svg>${nome}</label>`));
    }
    expect(html.match(/type="radio"/g)).toHaveLength(3);
  });
});

describe("o som", () => {
  test("only the Discoteca has the sound button, off at the start", () => {
    const disco = renderToString(
      createElement(DiscotecaViva, { discs: obras(3) }),
    );
    expect(disco).toMatch(
      /<button[^>]*aria-pressed="false"[^>]*>.*Som<\/button>/,
    );
    const livros = biblioteca();
    const filmes = renderToString(
      createElement(LocadoraViva, { films: obras(3) }),
    );
    expect(livros).not.toMatch(/Som<\/button>/);
    expect(filmes).not.toMatch(/Som<\/button>/);
  });
});

describe("os objetos da estante", () => {
  test("every object between items is hidden from assistive tech and unfocusable", () => {
    const html = biblioteca();
    const objetos =
      html.match(/<li[^>]*aria-hidden="true"[^>]*>.*?<\/li>/g) ?? [];
    expect(objetos.length).toBeGreaterThan(0);
    for (const objeto of objetos) {
      expect(objeto).not.toMatch(
        /<(a|button|input|select|textarea)\b|tabindex/,
      );
    }
  });

  test("a shelf with one book has no object before the book", () => {
    const html = renderToString(
      createElement(BibliotecaViva, { books: obras(1) }),
    );
    const lista = html.match(/<ol[^>]*>(.*?)<\/ol>/)?.[1] ?? "";
    expect(lista).toMatch(/^<li class="slot">/);
    expect(lista).not.toMatch(/^<li[^>]*aria-hidden/);
  });
});

test("reduced motion stops every animation in the room", () => {
  const css = readFileSync("components/comodos/luz/cena.module.css", "utf8");
  const bloco = css.match(
    /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?animation: none/,
  );
  expect(bloco).not.toBeNull();
});
