import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Biblioteca } from "components/comodos/biblioteca/Biblioteca";
import { TasteCover } from "components/composer/TasteCover";
import { WorkAttachment } from "components/entry/WorkAttachment";

/** O texto sem as marcas, como um leitor de tela lê. */
const text = (html: string) => html.replace(/<[^>]+>/g, "");

/** Só o que está dentro da capa tipográfica. */
const cover = (html: string) =>
  text(html.match(/data-capa="tipografica"[^]*?<\/span><\/span>/)?.[0] ?? "");

describe("a book or film without a cover never shows an empty cover", () => {
  test("on the Biblioteca shelf, the cover has the title and the year", () => {
    const html = renderToString(
      createElement(Biblioteca, {
        books: [
          {
            id: "00000001-1111-4111-8111-111111111111",
            title: "Quarto de Despejo",
            by: "Carolina Maria de Jesus",
            year: 1960,
            coverUrl: null,
          },
        ],
      }),
    );
    expect(cover(html)).toContain("Quarto de Despejo");
    expect(cover(html)).toContain("1960");
  });

  test.each(["livro", "filme"] as const)(
    "in a diary entry (%s), the cover has the title and the year",
    (comodo) => {
      const html = renderToString(
        createElement(WorkAttachment, {
          work: { comodo, title: "Bacurau", year: 2019, coverUrl: null },
        }),
      );
      expect(html).toContain('data-capa="tipografica"');
      expect(cover(html)).toContain("Bacurau");
      expect(cover(html)).toContain("2019");
      expect(html).not.toContain("<img");
    },
  );

  test("in the composer, the small cover shows the first letter of the title", () => {
    const html = renderToString(
      createElement(TasteCover, {
        coverUrl: null,
        width: 32,
        title: "bacurau",
      }),
    );
    expect(html).toContain('data-capa="tipografica"');
    expect(text(html)).toBe("B");
    expect(html).not.toContain("<svg");
  });
});
