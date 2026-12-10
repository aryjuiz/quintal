import {
  Atkinson_Hyperlegible_Next,
  Courier_Prime,
  Fraunces,
} from "next/font/google";

// As letras opcionais da escrita (personalização do diário). Sem preload:
// o navegador só baixa a letra que alguém escolheu e que aparece na tela.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  preload: false,
});
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  preload: false,
});
const courier = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier",
  preload: false,
});

/** As classes que definem --font-fraunces, --font-atkinson e --font-courier. */
export const LETRAS_DO_DIARIO = `${fraunces.variable} ${atkinson.variable} ${courier.variable}`;
