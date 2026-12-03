/** O modo escolhido em /eu: Café (claro), Vinho (escuro) ou o do sistema. */
export type ThemeChoice = "light" | "dark" | "system";

export const THEME_COOKIE = "quintal-tema";

/** Valor do cookie para o `data-theme` do <html>; qualquer outro vira sistema. */
export function parseTheme(value: string | undefined): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system";
}
