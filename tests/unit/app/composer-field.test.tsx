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
