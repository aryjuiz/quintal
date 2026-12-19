import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Composer } from "components/composer/Composer";
import { stopPlainEnter } from "components/composer/PhotoPicker";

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
        media: [],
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

test("the photo button comes last, in the photo color, with an empty media field", () => {
  const html = renderToString(createElement(Composer));
  const tools = ["Livro", "Filme", "Disco", "Fotos"].map((label) =>
    html.indexOf(`aria-label="${label}"`),
  );
  expect(tools.every((at) => at > 0)).toBe(true);
  expect([...tools].sort((a, b) => a - b)).toEqual(tools);
  expect(html).toContain("var(--comodo-foto)");
  // Só image/*: o iOS converte o HEIC para JPEG antes de entregar.
  expect(html).toContain('accept="image/*"');
  expect(html).toContain('name="media" value="[]"');
  expect(html).not.toContain("Tirar");
});

test("editing starts with the photos the moment has, each with its alt and Tirar", () => {
  const html = renderToString(
    createElement(Composer, {
      moment: {
        id: "11111111-1111-4111-8111-111111111111",
        body: "Praia.",
        kind: "thought",
        local: "",
        precision: "minute",
        tz: "America/Sao_Paulo",
        song: null,
        taste: null,
        place: null,
        media: [
          {
            id: "44444444-4444-4444-8444-444444444444",
            width: 4000,
            height: 3000,
            placeholder: "data:image/webp;base64,UklGRg==",
            alt: "Mar de ressaca",
          },
          {
            id: "55555555-5555-4555-8555-555555555555",
            width: 3000,
            height: 4000,
            placeholder: "data:image/webp;base64,UklGRh==",
            alt: null,
          },
        ],
      },
    }),
  );
  expect(html).toContain(
    'src="/api/v1/media/44444444-4444-4444-8444-444444444444/sm"',
  );
  expect(html).not.toContain("/_next/image");
  expect(html).toContain('aria-label="Descrição da foto 1"');
  expect(html).toContain('value="Mar de ressaca"');
  expect(html).toContain('aria-label="Tirar a foto 2"');
  expect(html).toContain("aspect-ratio:3000 / 4000");
  const media = html.match(/name="media" value="([^"]*)"/)![1];
  expect(JSON.parse(media.replace(/&quot;/g, '"'))).toEqual([
    { id: "44444444-4444-4444-8444-444444444444", alt: "Mar de ressaca" },
    { id: "55555555-5555-4555-8555-555555555555", alt: "" },
  ]);
});

test("a plain Enter in the photo alt does not save the moment; Ctrl or Cmd + Enter still does", () => {
  const press = (keys: {
    key: string;
    metaKey?: boolean;
    ctrlKey?: boolean;
  }) => {
    const preventDefault = jest.fn();
    stopPlainEnter({ metaKey: false, ctrlKey: false, ...keys, preventDefault });
    return preventDefault.mock.calls.length > 0;
  };
  expect(press({ key: "Enter" })).toBe(true);
  expect(press({ key: "Enter", ctrlKey: true })).toBe(false);
  expect(press({ key: "Enter", metaKey: true })).toBe(false);
  expect(press({ key: "a" })).toBe(false);
});
