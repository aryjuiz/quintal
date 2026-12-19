import { readFileSync } from "node:fs";
import { contrastRatio, parseLightDark } from "lib/contrast";
import {
  CORES,
  ESTILO_PADRAO,
  estiloDoDiario,
  estiloOuPadrao,
  estiloValido,
} from "lib/diario";

const css = readFileSync("design/tokens.css", "utf8");
const token = (name: string): { light: string; dark: string } => {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token ${name} não encontrado`);
  const alias = match[1].trim().match(/^var\((--[a-z0-9-]+)\)$/);
  return alias ? token(alias[1]) : parseLightDark(match[1].trim());
};
const BILHETE = { light: "#F9F9F8", dark: "#24201B" };
const FUNDOS = [token("--papel"), token("--folha"), BILHETE];
const COMODOS = [
  token("--comodo-livro"),
  token("--comodo-filme"),
  token("--comodo-disco"),
  token("--comodo-foto"),
];

test("estiloValido accepts the listed options", () => {
  const estilo = { cor: "ameixa", capa: "pauta", letra: "maquina" };
  expect(estiloValido(estilo)).toEqual(estilo);
  expect(estiloValido(ESTILO_PADRAO)).toEqual(ESTILO_PADRAO);
});

test("estiloValido refuses anything outside the lists", () => {
  const ok = { cor: "cafe", capa: "lisa", letra: "livro" };
  for (const ruim of [
    { ...ok, cor: "vermelho" },
    { ...ok, capa: "xadrez" },
    { ...ok, letra: "comic" },
    { ...ok, cor: "toString" },
    { ...ok, cor: undefined },
  ]) {
    expect(() => estiloValido(ruim as never)).toThrow(
      "Escolha uma das opções.",
    );
  }
});

describe.each(Object.entries(CORES))("cor %s", (_id, cor) => {
  test.each(["light", "dark"] as const)(
    "passes 4.5:1 over papel, folha and bilhete in %s",
    (modo) => {
      for (const fundo of FUNDOS) {
        expect(contrastRatio(cor[modo], fundo[modo])).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    },
  );

  test("is not a room colour", () => {
    for (const comodo of COMODOS) {
      expect(cor.light).not.toBe(comodo.light);
      expect(cor.dark).not.toBe(comodo.dark);
    }
  });
});

test("estiloDoDiario sets --cafe and --font-escrita, not --font-read", () => {
  const css = estiloDoDiario(ESTILO_PADRAO) as Record<string, string>;
  expect(css["--cafe"]).toContain("light-dark(");
  expect(css["--font-escrita"]).toContain("var(--font-literata)");
  expect(css["--margem-diario"]).toBe(
    `color-mix(in srgb, ${css["--cafe"]} 35%, var(--margem))`,
  );
  expect(css).not.toHaveProperty("--font-read");
});

test("estiloOuPadrao keeps a valid trio and falls back field by field", () => {
  const ok = { cor: "ameixa", capa: "pauta", letra: "maquina" };
  expect(estiloOuPadrao(ok)).toEqual(ok);
  expect(estiloOuPadrao({ ...ok, cor: "vermelho" })).toEqual({
    ...ok,
    cor: ESTILO_PADRAO.cor,
  });
  expect(estiloOuPadrao({ ...ok, capa: "toString", letra: "x" })).toEqual({
    cor: "ameixa",
    capa: ESTILO_PADRAO.capa,
    letra: ESTILO_PADRAO.letra,
  });
  expect(estiloOuPadrao({ cor: "a", capa: "b", letra: "c" })).toEqual(
    ESTILO_PADRAO,
  );
});
