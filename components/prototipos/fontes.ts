import { Bebas_Neue, Caveat } from "next/font/google";

// Fontes só dos Cômodos, carregadas uma vez e usadas por variável CSS.

/** Letra de mão: legendas do Varal e bilhetes. */
export const caveat = Caveat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-hand",
  weight: ["500", "700"],
});

/** Letreiro de locadora: neon e etiquetas das fitas. */
export const bebas = Bebas_Neue({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-marquee",
  weight: "400",
});
