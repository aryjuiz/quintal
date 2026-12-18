import type { CSSProperties } from "react";
import { ValidationError } from "infra/errors";

/**
 * A personalização do diário (M7 leve): a cor da tinta, a capa do caderno e
 * a letra da escrita, sempre dentro dos tokens. Cada cor passa de 4,5:1
 * (todas medem acima de 7:1) sobre papel, folha e bilhete nos dois modos,
 * e nenhuma repete uma cor de cômodo (verde, vinho, anil e ocre dizem de
 * que cômodo algo é).
 */

export type CorDiario = "cafe" | "ameixa" | "grafite" | "oliva";
export type CapaDiario = "lisa" | "pauta" | "quadriculado" | "pontilhado";
export type LetraDiario = "livro" | "revista" | "legivel" | "maquina";

export const CORES: Record<
  CorDiario,
  { nome: string; light: string; dark: string }
> = {
  cafe: { nome: "Café", light: "#7a4a2e", dark: "#dcae88" },
  ameixa: { nome: "Ameixa", light: "#6e3a62", dark: "#dcaad0" },
  grafite: { nome: "Grafite", light: "#454a52", dark: "#c3c8cf" },
  oliva: { nome: "Oliva", light: "#56561c", dark: "#cfcf8a" },
};

export const CAPAS: Record<CapaDiario, string> = {
  lisa: "Lisa",
  pauta: "Pautada",
  quadriculado: "Quadriculada",
  pontilhado: "Pontilhada",
};

/** A letra da escrita; a interface continua em Figtree. */
export const LETRAS: Record<
  LetraDiario,
  { nome: string; descricao: string; variavel: string }
> = {
  livro: {
    nome: "Livro",
    descricao: "Literata, a serifa de sempre",
    variavel: "var(--font-literata)",
  },
  revista: {
    nome: "Revista",
    descricao: "Fraunces, serifa macia",
    variavel: "var(--font-fraunces)",
  },
  legivel: {
    nome: "Legível",
    descricao: "Atkinson, feita para ler fácil",
    variavel: "var(--font-atkinson)",
  },
  maquina: {
    nome: "Máquina",
    descricao: "Courier Prime, de máquina de escrever",
    variavel: "var(--font-courier)",
  },
};

export type EstiloDiario = {
  cor: CorDiario;
  capa: CapaDiario;
  letra: LetraDiario;
};

export const ESTILO_PADRAO: EstiloDiario = {
  cor: "cafe",
  capa: "lisa",
  letra: "livro",
};

/**
 * As variáveis que o diário troca: a tinta da marca, a linha da margem
 * tingida de leve com ela e a letra da escrita.
 */
export function estiloDoDiario(estilo: EstiloDiario): CSSProperties {
  const cor = CORES[estilo.cor];
  const tinta = `light-dark(${cor.light}, ${cor.dark})`;
  return {
    "--cafe": tinta,
    "--margem-diario": `color-mix(in srgb, ${tinta} 35%, var(--margem))`,
    "--font-escrita": `${LETRAS[estilo.letra].variavel}, Georgia, serif`,
  } as CSSProperties;
}

/**
 * O estilo guardado no banco, campo a campo: um valor fora das listas (de uma
 * versão antiga) cai no padrão em vez de derrubar a página.
 */
export function estiloOuPadrao(row: {
  cor: unknown;
  capa: unknown;
  letra: unknown;
}): EstiloDiario {
  const ou = <T extends string>(
    lista: Record<T, unknown>,
    valor: unknown,
    padrao: T,
  ): T =>
    typeof valor === "string" && Object.hasOwn(lista, valor)
      ? (valor as T)
      : padrao;
  return {
    cor: ou(CORES, row.cor, ESTILO_PADRAO.cor),
    capa: ou(CAPAS, row.capa, ESTILO_PADRAO.capa),
    letra: ou(LETRAS, row.letra, ESTILO_PADRAO.letra),
  };
}

/** Confere a escolha de quem veio da borda: só valem as opções das listas. */
export function estiloValido(input: {
  cor: unknown;
  capa: unknown;
  letra: unknown;
}): EstiloDiario {
  const tem = (lista: object, valor: unknown) =>
    typeof valor === "string" && Object.hasOwn(lista, valor);
  if (
    !tem(CORES, input.cor) ||
    !tem(CAPAS, input.capa) ||
    !tem(LETRAS, input.letra)
  ) {
    throw new ValidationError({ message: "Escolha uma das opções." });
  }
  return input as EstiloDiario;
}
