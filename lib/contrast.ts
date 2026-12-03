/** Contraste entre duas cores #rrggbb pela fórmula de luminância relativa da WCAG 2.x, com 2 casas. */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/** Lê `light-dark(#aaaaaa, #bbbbbb)` e devolve as cores do modo claro e do escuro. */
export function parseLightDark(value: string): { light: string; dark: string } {
  const match = value.match(
    /^light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)$/i,
  );
  if (!match)
    throw new Error(`Esperava light-dark(#rrggbb, #rrggbb), veio: ${value}`);
  return { light: match[1].toLowerCase(), dark: match[2].toLowerCase() };
}

function luminance(hex: string): number {
  const match = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!match) throw new Error(`Cor inválida: ${hex}`);
  const [red, green, blue] = match.slice(1).map((part) => {
    const channel = parseInt(part, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
