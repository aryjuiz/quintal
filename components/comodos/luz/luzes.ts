import type { Comodo } from "lib/comodo";

/**
 * As luzes de cada estante. "Dia" é a estante de sempre, sem cena; as outras
 * apagam a sala e acendem uma luz que é do cômodo: abajur ou vela na
 * Biblioteca, neon ou fita RGB na Locadora, palco ou globo na Discoteca.
 */
export type ComodoComLuz = Exclude<Comodo, "foto">;

export type Luz =
  "dia" | "abajur" | "vela" | "neon" | "rgb" | "palco" | "globo";

export const LUZES: Record<ComodoComLuz, { luz: Luz; nome: string }[]> = {
  livro: [
    { luz: "abajur", nome: "Abajur" },
    { luz: "vela", nome: "Vela" },
    { luz: "dia", nome: "Dia" },
  ],
  filme: [
    { luz: "neon", nome: "Neon" },
    { luz: "rgb", nome: "RGB" },
    { luz: "dia", nome: "Dia" },
  ],
  disco: [
    { luz: "palco", nome: "Palco" },
    { luz: "globo", nome: "Globo" },
    { luz: "dia", nome: "Dia" },
  ],
};

/** Luminosidade de 20 a 100: nunca escuro de não ver a capa. */
export const NIVEL_MIN = 20;
export const NIVEL_MAX = 100;
export const NIVEL_PADRAO = 60;

export function nivelValido(valor: unknown): number {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return NIVEL_PADRAO;
  return Math.min(NIVEL_MAX, Math.max(NIVEL_MIN, Math.round(numero)));
}

export function luzValida(comodo: ComodoComLuz, valor: unknown): Luz {
  const achada = LUZES[comodo].find((opcao) => opcao.luz === valor);
  return achada ? achada.luz : LUZES[comodo][0].luz;
}

/** "abajur:60" do cookie, ou nada quando o cookie falta ou não vale. */
export function lerCookieDaLuz(
  comodo: ComodoComLuz,
  valor: string | undefined,
): { luzInicial: Luz; nivelInicial: number } | null {
  const [luz, nivel] = (valor ?? "").split(":");
  if (!LUZES[comodo].some((opcao) => opcao.luz === luz)) return null;
  return { luzInicial: luz as Luz, nivelInicial: nivelValido(nivel) };
}

/** O cookie da luz de cada cômodo: o servidor lê e a página já chega acesa. */
export const cookieDaLuz = (comodo: ComodoComLuz) => `quintal-luz-${comodo}`;

/** Guarda a escolha neste aparelho, por um ano. */
export function gravarCookieDaLuz(
  comodo: ComodoComLuz,
  escolha: { luz: Luz; nivel: number },
): void {
  const seguro = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${cookieDaLuz(comodo)}=${escolha.luz}:${escolha.nivel}; path=/; max-age=31536000; samesite=lax${seguro}`;
}
