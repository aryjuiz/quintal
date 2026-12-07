import { readFileSync } from "node:fs";
import { parseLightDark } from "lib/contrast";
import { THEME_COLOR } from "lib/theme-color";

const css = readFileSync("design/tokens.css", "utf8");
const token = (name: string): { light: string; dark: string } => {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token ${name} não encontrado`);
  const alias = match[1].trim().match(/^var\((--[a-z0-9-]+)\)$/);
  return alias ? token(alias[1]) : parseLightDark(match[1].trim());
};

test("the browser theme color is the --paper of each mode", () => {
  const paper = token("--paper");
  expect(THEME_COLOR.light.toLowerCase()).toBe(paper.light);
  expect(THEME_COLOR.dark.toLowerCase()).toBe(paper.dark);
});

test("the app icon uses only --paper and --brand colours", () => {
  const svg = readFileSync("app/icon.svg", "utf8").toLowerCase();
  const found = new Set(svg.match(/#[0-9a-f]{6}/g));
  const allowed = new Set(
    ["--paper", "--brand"].flatMap((name) => {
      const pair = token(name);
      return [pair.light, pair.dark];
    }),
  );
  expect(found.size).toBeGreaterThan(0);
  for (const color of found) expect(allowed).toContain(color);
});
