import { readFileSync } from "node:fs";
import { contrastRatio } from "lib/contrast";

const css = readFileSync("components/comodos/luz/cena.module.css", "utf8");

const COMODOS = ["livro", "filme", "disco"] as const;

/** Acha `--nome: #rrggbb;` dentro do bloco que começa no seletor dado. */
function dentroDe(seletor: string): string {
  const inicio = css.indexOf(`${seletor} {`);
  if (inicio < 0) throw new Error(`bloco ${seletor} não encontrado`);
  return css.slice(inicio, css.indexOf("}", inicio));
}

function cor(bloco: string, nome: string): string {
  const achou = bloco.match(new RegExp(`${nome}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!achou) throw new Error(`${nome} não encontrado`);
  return achou[1];
}

const blocoDasTintas = dentroDe(
  '.cena:not([data-luz="dia"]) :is(section, ol, h2)',
);
const TINTAS = ["--tinta", "--tinta-2", "--tinta-3"].map(
  (nome) => [nome, cor(blocoDasTintas, nome)] as const,
);

describe("a sala à noite", () => {
  test.each(COMODOS)("as tintas passam 4,5:1 nas paredes de %s", (comodo) => {
    const bloco = dentroDe(`.cena[data-comodo="${comodo}"]`);
    const paredes = [cor(bloco, "--parede-noite"), cor(bloco, "--parede-dia")];
    const abaixo = TINTAS.flatMap(([nome, tinta]) =>
      paredes
        .map((parede) => ({
          nome,
          parede,
          razao: contrastRatio(tinta, parede),
        }))
        .filter(({ razao }) => razao < 4.5),
    );
    expect(abaixo).toEqual([]);
  });

  test("a parede clareada pelo ambiente no máximo ainda passa com --tinta-3", () => {
    const tintaMenor = TINTAS.find(([nome]) => nome === "--tinta-3")![1];
    expect(contrastRatio(tintaMenor, "#3a3f5c")).toBeGreaterThanOrEqual(4.5);
  });
});
