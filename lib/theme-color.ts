/**
 * Cor da barra do navegador: o `--paper` de cada modo em design/tokens.css.
 * O `viewport` do Next não lê CSS, então os valores moram aqui; o teste em
 * tests/unit/design/brand-assets.test.ts falha se saírem de sincronia.
 */
export const THEME_COLOR = { light: "#fafaf7", dark: "#1b1714" } as const;
