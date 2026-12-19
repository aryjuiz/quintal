import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Composer } from "components/composer/Composer";

// As server actions tocam o banco; aqui só importa o que o campo mostra.
jest.mock("app/(app)/diario/actions", () => ({
  createMomentAction: jest.fn(),
  updateMomentAction: jest.fn(),
}));

test("the writing field sits at the top of the notebook with no invitation card", () => {
  const html = renderToString(createElement(Composer));
  expect(html).toContain("O que ficou de hoje?");
  expect(html).toContain("Guardar");
  expect(html).not.toContain("Puxa uma cadeira");
});

test("book and film share one taste field: one work per moment", () => {
  const html = renderToString(createElement(Composer));
  expect(html).toContain('aria-label="Livro"');
  expect(html).toContain('aria-label="Filme"');
  expect(html.match(/name="taste"/g)).toHaveLength(1);
});

test("editing a moment with a series shows it in the film chip only", () => {
  const html = renderToString(
    createElement(Composer, {
      moment: {
        id: "11111111-1111-4111-8111-111111111111",
        body: "Maratona.",
        kind: "thought",
        local: "",
        precision: "minute",
        tz: "America/Sao_Paulo",
        song: null,
        place: null,
        taste: {
          item: {
            id: "22222222-2222-4222-8222-222222222222",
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
      },
    }),
  );
  expect(html).toContain("Filme: </span>");
  expect(html).not.toContain("Livro: </span>");
  expect(html).toContain("Vendo");
  expect(html).toContain("&quot;itemId&quot;:&quot;22222222");
});

test("the composer has a place button, a hidden place field and no geolocation", () => {
  const html = renderToString(createElement(Composer, {}));
  expect(html).toContain('aria-label="Lugar"');
  expect(html.match(/name="place"/g)).toHaveLength(1);
  expect(html).not.toMatch(/localização|geolocation/i);
});
