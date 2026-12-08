import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { TastePicker } from "components/composer/TastePicker";

const choice = {
  item: {
    id: "11111111-1111-4111-8111-111111111111",
    kind: "book" as const,
    provider: "openlibrary" as const,
    title: "Grande sertão",
    creator: "João Guimarães Rosa",
    year: 1956,
    coverUrl: null,
  },
  status: "doing" as const,
  rating: null,
};

const render = (props: Partial<Parameters<typeof TastePicker>[0]>) =>
  renderToString(
    createElement(TastePicker, {
      group: "book",
      choice: null,
      onChange: () => {},
      open: false,
      onOpenChange: () => {},
      ...props,
    }),
  );

test("without a book: no chip and the search in a closed panel", () => {
  const html = render({});
  expect(html).not.toContain("Tirar o livro");
  expect(html).toContain("Buscar livro");
  expect(html).toMatch(/aria-label="Livro do momento" hidden/);
});

test("with a book: the chip says the title and the status", () => {
  const html = render({ choice });
  expect(html).toContain("Grande sertão");
  expect(html).toContain("Lendo");
  expect(html).toContain('aria-label="Tirar o livro"');
});

test("the film picker ignores a book, says where the data comes from, and searches films", () => {
  const html = render({ group: "film", choice, open: true });
  expect(html).not.toContain("Grande sertão");
  expect(html).toContain("Buscar filme ou série");
  // A frase que os termos do TMDB exigem, traduzida, com o logo oficial
  // pequeno ao lado (menos destacado que a marca do Quintal).
  expect(html).toContain(
    "Este produto usa o TMDB e as APIs do TMDB, mas não é endossado, certificado nem aprovado de outra forma pelo TMDB.",
  );
  expect(html).toMatch(
    /<img[^>]*alt="TMDB"[^>]*src="\/tmdb-logo\.svg"|<img[^>]*src="\/tmdb-logo\.svg"[^>]*alt="TMDB"/,
  );
});

test("a chosen film offers seen and seen again, never in progress", () => {
  const html = render({
    group: "film",
    open: true,
    choice: {
      item: {
        ...choice.item,
        kind: "film",
        provider: "tmdb",
        title: "Central do Brasil",
      },
      status: "done",
      rating: 5,
    },
  });
  for (const label of ["Quero ver", "Vi", "Revi"])
    expect(html).toContain(label);
  expect(html).not.toContain("Vendo");
  expect(html).toContain('aria-valuetext="5 estrelas"');
});

test("open on a chosen book: status options and the rating, then Pronto", () => {
  const html = render({ choice, open: true });
  for (const label of ["Quero ler", "Lendo", "Li", "Reli", "Nota", "Pronto"]) {
    expect(html).toContain(label);
  }
  expect(html).toContain('type="range"');
  expect(html).toContain('aria-valuetext="Sem nota"');
});

test("wanting a book hides the rating", () => {
  const html = render({ choice: { ...choice, status: "want" }, open: true });
  expect(html).not.toContain('type="range"');
  expect(html).toContain("A nota fica para depois de ler.");
});

test("the book picker has no TMDB logo or notice", () => {
  const html = render({ open: true });
  expect(html).not.toContain("tmdb-logo.svg");
  expect(html).not.toContain("TMDB");
});
