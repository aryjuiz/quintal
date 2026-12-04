import { readFileSync } from "node:fs";
import { films } from "components/prototipos/locadora/data";
import { contrastRatio, parseLightDark } from "lib/contrast";

// Cada cômodo tem parede própria; o texto sobre ela precisa de AA nos dois modos.
const css = (room: string) =>
  readFileSync(`components/prototipos/${room}/${room}.module.css`, "utf8");

const color = (source: string, name: string) => {
  const match = source.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`${name} não encontrado`);
  const value = match[1].trim();
  return value.startsWith("light-dark")
    ? parseLightDark(value)
    : { light: value, dark: value };
};

type Pair = [
  label: string,
  fg: { light: string; dark: string },
  bg: { light: string; dark: string },
];
const fixed = (hex: string) => ({ light: hex, dark: hex });

const roomPairs = (room: string): Pair[] => {
  const source = css(room);
  const pairs: Pair[] = [];
  for (const fg of ["--on-wall", "--on-wall-muted"]) {
    for (const bg of ["--wall", "--wall-deep"]) {
      pairs.push([
        `${room} ${fg} / ${bg}`,
        color(source, fg),
        color(source, bg),
      ]);
    }
  }
  return pairs;
};

const TEXT: Pair[] = [
  ...roomPairs("locadora"),
  ...roomPairs("discoteca"),
  ...roomPairs("varal"),
  // Locadora: verso da fita, etiquetas e bilhete
  ["verso", fixed("#f1f1f4"), fixed("#1b1a1f")],
  ["verso data", fixed("#c9c9d3"), fixed("#1b1a1f")],
  ["Ver ficha", fixed("#1b1208"), fixed("#ffd166")],
  ["faixa da caixa", fixed("#ffd166"), fixed("#111111")],
  ["selo rebobine", fixed("#3a1d0b"), fixed("#ffd166")],
  ["bilhete", fixed("#3d2a06"), fixed("#fff3c4")],
  ...films.map((film): Pair => [
    `etiqueta ${film.genre} (${film.id})`,
    fixed("#1b1208"),
    fixed(film.tag),
  ]),
  // Discoteca: barra Na vitrola
  ["vitrola kicker", fixed("#ffb347"), fixed("#180e09")],
  ["vitrola título", fixed("#fbeee0"), fixed("#180e09")],
  ["botão Ficha", fixed("#2a1606"), fixed("#ffb347")],
  // Varal: legenda à mão na polaroid
  ["legenda", fixed("#3b2a20"), fixed("#fffdf8")],
  ["legenda data", fixed("#6b5242"), fixed("#fffdf8")],
  // Cômodos: texto das portas sobre a cor de cada uma
  ["porta Biblioteca", fixed("#e8d5c3"), fixed("#4a3022")],
  ["porta Locadora", fixed("#e8d5c3"), fixed("#6e1a26")],
  ["porta Discoteca", fixed("#e8d5c3"), fixed("#3b2a1e")],
  [
    "porta Varal",
    parseLightDark("light-dark(#6b5242, #d9c6bc)"),
    parseLightDark("light-dark(#f3ebdf, #2a1a1f)"),
  ],
  // Ficha: estrelas sobre --surface
  [
    "estrelas",
    parseLightDark("light-dark(#945812, #f0b45a)"),
    parseLightDark("light-dark(#fdfaf7, #2a1d21)"),
  ],
];

describe("contraste dos Cômodos", () => {
  test.each(["light", "dark"] as const)("texto ≥ 4,5:1 no modo %s", (mode) => {
    const below = TEXT.map(
      ([label, fg, bg]) => [label, contrastRatio(fg[mode], bg[mode])] as const,
    ).filter(([, ratio]) => ratio < 4.5);
    expect(below).toEqual([]);
  });
});
