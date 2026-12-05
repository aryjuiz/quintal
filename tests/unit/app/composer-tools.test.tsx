import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { ComposerTools } from "components/composer/ComposerTools";

test("only the kinds with a ready resource get a button, in the room color", () => {
  const html = renderToString(
    createElement(ComposerTools, { available: ["disco"] }),
  );
  expect(html).toContain("Disco");
  expect(html).toContain("var(--comodo-disco)");
  expect(html).not.toContain("Livro");
  expect(html).not.toContain("Filme");
  expect(html).not.toContain("Fotos");
});

test("with nothing available it renders no buttons", () => {
  const html = renderToString(createElement(ComposerTools, { available: [] }));
  expect(html).not.toContain("<button");
});
