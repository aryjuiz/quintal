import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Biblioteca } from "components/comodos/biblioteca/Biblioteca";
import { Convite } from "components/comodos/Convite";
import { Ficha } from "components/comodos/Ficha";
import { Discoteca } from "components/comodos/discoteca/Discoteca";
import { Locadora } from "components/comodos/locadora/Locadora";
import type { ShelfObject } from "components/comodos/tipos";

const item = (n: number, extra: Partial<ShelfObject> = {}): ShelfObject => ({
  id: `0000000${n}-1111-4111-8111-111111111111`,
  title: `Obra ${n}`,
  by: `Autoria ${n}`,
  coverUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  addedLabel: "4 de dezembro de 2026",
  dayHref: "/diario?dia=2026-12-04",
  ...extra,
});

/** O texto sem as marcas, como um leitor de tela lê. */
const text = (html: string) => html.replace(/<[^>]+>/g, "");

describe("Discoteca", () => {
  const html = renderToString(
    createElement(Discoteca, {
      discs: [item(1, { title: "Clube da Esquina", by: "Milton" }), item(2)],
    }),
  );

  test("each disc is a button that puts it on the turntable", () => {
    expect(html).toContain(
      'aria-label="Clube da Esquina, Milton. Pôr na vitrola"',
    );
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);
  });

  test("shows the real cover and the caption, without a middle dot", () => {
    expect(html).toContain('alt="Capa de Clube da Esquina"');
    expect(text(html)).toContain("Clube da Esquina");
    expect(text(html)).not.toContain("·");
  });

  test("nothing is spinning before the person chooses", () => {
    expect(text(html)).not.toContain("Na vitrola");
  });
});

describe("Locadora", () => {
  const html = renderToString(
    createElement(Locadora, {
      films: [
        item(1, { title: "Central do Brasil", group: "Drama", rating: 4.5 }),
        item(2, { group: "Comédia" }),
      ],
    }),
  );

  test("groups the tapes in aisles and each tape can be turned over", () => {
    expect(html).toMatch(/<h2[^>]*>Drama<\/h2>/);
    expect(html).toMatch(/<h2[^>]*>Comédia<\/h2>/);
    expect(html).toContain("Central do Brasil. Virar a fita");
    expect(html).toContain('alt="Pôster de Central do Brasil"');
  });

  test("the back of the tape says since when, true for any status", () => {
    expect(text(html)).toContain("Desde 4 de dezembro de 2026");
    expect(text(html)).not.toContain("Vi em");
  });

  test("the back of the tape is inert until it is turned", () => {
    expect(html).toMatch(
      /aria-label="Verso de Central do Brasil"[^>]*inert|inert[^>]*aria-label="Verso de Central do Brasil"/,
    );
  });
});

describe("Biblioteca", () => {
  const html = renderToString(
    createElement(Biblioteca, {
      books: [item(1, { title: "Torto Arado", by: "Itamar Vieira Junior" })],
    }),
  );

  test("the card says the book's status next to the rating", () => {
    const card = renderToString(
      createElement(Ficha, {
        item: item(1, { title: "Torto Arado", status: "Reli", rating: 5 }),
        art: null,
        onClose: () => {},
      }),
    );
    expect(text(card)).toContain("Reli");
  });

  test("books stand on the shelf and open their card", () => {
    expect(html).toContain('data-shelf="prateleira"');
    expect(html).toContain(
      'aria-label="Torto Arado, Itamar Vieira Junior. Abrir a ficha"',
    );
    expect(html).toContain('alt="Capa de Torto Arado"');
  });
});

describe("a book or film without a cover", () => {
  test("gets a typographic cover with its title and author", () => {
    const html = renderToString(
      createElement(Biblioteca, {
        books: [
          item(1, {
            title: "Quarto de Despejo",
            by: "Carolina Maria de Jesus",
            coverUrl: null,
          }),
        ],
      }),
    );
    expect(html).toContain('data-capa="tipografica"');
    expect(text(html)).toContain("Quarto de Despejo");
    expect(text(html)).toContain("Carolina Maria de Jesus");
    expect(html).not.toContain("<img");
  });

  test("without an author, the label says only the title", () => {
    const html = renderToString(
      createElement(Biblioteca, {
        books: [item(1, { title: "Sem Nome", by: null, coverUrl: null })],
      }),
    );
    expect(html).toContain('aria-label="Sem Nome. Abrir a ficha"');
  });

  test("a film gets a typographic poster with its year under the title", () => {
    const html = renderToString(
      createElement(Locadora, {
        films: [
          item(1, { title: "Bacurau", by: null, year: 2019, coverUrl: null }),
        ],
      }),
    );
    expect(html).toContain('data-capa="tipografica"');
    const cover = html.match(/data-capa="tipografica"[^]*?<\/span><\/span>/);
    expect(text(cover?.[0] ?? "")).toContain("Bacurau");
    expect(text(cover?.[0] ?? "")).toContain("2019");
    expect(html).not.toContain("<img");
  });
});

describe("Convite", () => {
  test.each([
    ["livro", "Seus livros aparecem aqui quando você escrever sobre um."],
    ["filme", "Seus filmes aparecem aqui quando você escrever sobre um."],
    [
      "disco",
      "Seus discos aparecem aqui quando você ligar uma música a um registro.",
    ],
  ] as const)("an empty %s room invites to write", (comodo, phrase) => {
    const html = renderToString(createElement(Convite, { comodo }));
    expect(text(html)).toContain(phrase);
    expect(html).toContain('href="/diario/novo"');
  });
});
