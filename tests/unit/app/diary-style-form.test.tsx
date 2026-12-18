import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { EstiloDiario } from "lib/diario";
import { DiaryStyleForm } from "components/profile/DiaryStyleForm";

jest.mock("app/(app)/eu/actions", () => ({
  updateDiaryStyleAction: jest.fn(),
}));

const render = (
  estilo: EstiloDiario = { cor: "cafe", capa: "lisa", letra: "livro" },
) => renderToString(createElement(DiaryStyleForm, { estilo }));

const radios = (html: string, name: string) =>
  html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`, "g")) ?? [];

test("offers four colors, four covers (plus Foto, disabled) and four letters", () => {
  const html = render();
  expect(radios(html, "cor")).toHaveLength(4);
  expect(radios(html, "letra")).toHaveLength(4);
  const capas = radios(html, "capa");
  expect(capas).toHaveLength(5);
  expect(capas.filter((tag) => tag.includes("disabled"))).toHaveLength(1);
  expect(html).toContain("Foto");
});

test("each group is a fieldset with a legend", () => {
  const html = render();
  expect(html.match(/<fieldset/g)).toHaveLength(3);
  for (const legend of ["Cor da tinta", "Capa", "Letra da escrita"]) {
    expect(html).toMatch(new RegExp(`<legend[^>]*>${legend}</legend>`));
  }
});

test("the saved choice comes checked, and only it", () => {
  const html = render({ cor: "ameixa", capa: "pauta", letra: "maquina" });
  const checked = (name: string) =>
    radios(html, name)
      .filter((tag) => tag.includes("checked"))
      .map((tag) => /value="([^"]+)"/.exec(tag)?.[1]);
  expect(checked("cor")).toEqual(["ameixa"]);
  expect(checked("capa")).toEqual(["pauta"]);
  expect(checked("letra")).toEqual(["maquina"]);
});

test("works as a plain form with a Guardar submit and no title field", () => {
  const html = render();
  expect(html).toContain('type="submit"');
  expect(html).toContain("Guardar");
  expect(html).not.toContain('name="diary_title"');
});
