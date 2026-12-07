import { readFileSync } from "node:fs";
import { contrastRatio, parseLightDark } from "lib/contrast";

const css = readFileSync("design/tokens.css", "utf8");
const token = (name: string): { light: string; dark: string } => {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token ${name} não encontrado`);
  const alias = match[1].trim().match(/^var\((--[a-z0-9-]+)\)$/);
  return alias ? token(alias[1]) : parseLightDark(match[1].trim());
};

// --bilhete é color-mix e lib/contrast não lê color-mix: valores fixos aqui.
const BILHETE = { light: "#F9F9F8", dark: "#24201B" };
const TEXT_COLORS = [
  "--tinta",
  "--tinta-2",
  "--tinta-3",
  "--cafe",
  "--comodo-livro",
  "--comodo-filme",
  "--comodo-disco",
  "--comodo-foto",
];

const TEXT_PAIRS: [string, string][] = [
  ...TEXT_COLORS.flatMap((fg): [string, string][] => [
    [fg, "--papel"],
    [fg, "--folha"],
  ]),
  ["--accent-ink", "--accent"],
  ["--aud-private-ink", "--aud-private-bg"],
  ["--aud-circle-ink", "--aud-circle-bg"],
  ["--aud-select-ink", "--aud-select-bg"],
  ["--aud-community-ink", "--aud-community-bg"],
  ["--aud-link-ink", "--aud-link-bg"],
  ["--face-a-ink", "--face-a-bg"],
  ["--face-b-ink", "--face-b-bg"],
  ["--face-c-ink", "--face-c-bg"],
];
const NON_TEXT_PAIRS: [string, string, number][] = [
  ["--margem", "--folha", 1.3],
  ["--focus", "--papel", 3],
];

describe("design tokens", () => {
  type Pair = [string, string, number?];
  const below = (pairs: Pair[], mode: "light" | "dark", minimum: number) =>
    pairs
      .map(
        ([fg, bg, own]) =>
          [
            fg,
            bg,
            contrastRatio(token(fg)[mode], token(bg)[mode]),
            own ?? minimum,
          ] as const,
      )
      .filter(([, , ratio, min]) => ratio < min);

  test("contrastRatio follows WCAG", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#a4472f", "#ffffff")).toBe(5.96);
  });

  test("parseLightDark rejects plain colors", () => {
    expect(parseLightDark("light-dark(#fbf6ee, #1c1815)")).toEqual({
      light: "#fbf6ee",
      dark: "#1c1815",
    });
    expect(() => parseLightDark("#fbf6ee")).toThrow();
  });

  test.each(["light", "dark"] as const)(
    "text reaches 4.5:1 in %s mode",
    (mode) => {
      expect(below(TEXT_PAIRS, mode, 4.5)).toEqual([]);
    },
  );

  test.each(["light", "dark"] as const)(
    "text reaches 4.5:1 on the bilhete background in %s mode",
    (mode) => {
      const failing = TEXT_COLORS.filter(
        (fg) => contrastRatio(token(fg)[mode], BILHETE[mode]) < 4.5,
      );
      expect(failing).toEqual([]);
    },
  );

  test.each(["light", "dark"] as const)(
    "non-text reaches its minimum in %s mode",
    (mode) => {
      expect(below(NON_TEXT_PAIRS, mode, 3)).toEqual([]);
    },
  );

  test("modes are not named Café or Vinho in tokens", () => {
    expect(css).not.toMatch(/Café|Vinho/);
  });

  test("theme follows the system and can be forced", () => {
    expect(css).toContain("color-scheme: light dark");
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain(':root[data-theme="light"]');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });
});
