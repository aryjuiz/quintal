import { readFileSync } from "node:fs";
import { contrastRatio, parseLightDark } from "lib/contrast";

const css = readFileSync("design/tokens.css", "utf8");
const token = (name: string) => {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token ${name} não encontrado`);
  return parseLightDark(match[1].trim());
};

const TEXT_PAIRS: [string, string][] = [
  ["--ink", "--paper"],
  ["--ink", "--surface"],
  ["--ink-muted", "--paper"],
  ["--ink-muted", "--surface"],
  ["--accent-ink", "--accent"],
  ["--accent-strong", "--accent-soft"],
  ["--brand", "--paper"],
  ["--brand", "--brand-soft"],
  ["--aud-private-ink", "--aud-private-bg"],
  ["--aud-circle-ink", "--aud-circle-bg"],
  ["--aud-select-ink", "--aud-select-bg"],
  ["--aud-community-ink", "--aud-community-bg"],
  ["--aud-link-ink", "--aud-link-bg"],
  ["--face-a-ink", "--face-a-bg"],
  ["--face-b-ink", "--face-b-bg"],
  ["--face-c-ink", "--face-c-bg"],
];
const NON_TEXT_PAIRS: [string, string][] = [
  ["--mosaic-filled", "--surface"],
  ["--focus", "--paper"],
  ["--ink-faint", "--paper"],
];

describe("design tokens", () => {
  const below = (
    pairs: [string, string][],
    mode: "light" | "dark",
    minimum: number,
  ) =>
    pairs
      .map(
        ([fg, bg]) =>
          [fg, bg, contrastRatio(token(fg)[mode], token(bg)[mode])] as const,
      )
      .filter(([, , ratio]) => ratio < minimum);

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
    "non-text reaches 3:1 in %s mode",
    (mode) => {
      expect(below(NON_TEXT_PAIRS, mode, 3)).toEqual([]);
    },
  );

  test("theme follows the system and can be forced", () => {
    expect(css).toContain("color-scheme: light dark");
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain(':root[data-theme="light"]');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });
});
