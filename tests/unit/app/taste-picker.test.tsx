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
      kind: "book",
      choice: null,
      onChange: () => {},
      open: false,
      onOpenChange: () => {},
      ...props,
    }),
  );

test("without a book: no chip, an empty field and the search in a closed panel", () => {
  const html = render({});
  expect(html).toContain('name="taste" value=""');
  expect(html).not.toContain("Tirar o livro");
  expect(html).toContain("Buscar livro");
  expect(html).toMatch(/aria-label="Livro do momento" hidden/);
});

test("with a book: the chip says the title and the status; the field carries the id", () => {
  const html = render({ choice });
  expect(html).toContain("Grande sertão");
  expect(html).toContain("Lendo");
  expect(html).toContain('aria-label="Tirar o livro"');
  expect(html).toContain(
    "&quot;itemId&quot;:&quot;11111111-1111-4111-8111-111111111111&quot;",
  );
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
