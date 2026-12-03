// Dados de exemplo da Locadora. No app, vêm dos momentos de gosto (taste_items + moments).
// Pôsteres: Wikipédia em português (arquivos de uso restrito, só para este protótipo).
// A busca de filmes da iTunes Search API não devolve resultados (veja o PR);
// no app, os pôsteres vêm do TMDB, com atribuição.

import type { When } from "lib/comodos";
import type { Plateia } from "../compartilhado/Audience";

export type Film = {
  id: string;
  title: string;
  year: number;
  director: string;
  /** Caminho do arquivo na Wikipédia em português ("a/ab/Arquivo.jpg"). */
  poster: string;
  /** Etiqueta da prateleira, como nas locadoras. */
  genre: string;
  /** Cor da etiqueta e da lombada. */
  tag: string;
  rating: number;
  watched: When;
  note: string;
  place: string | null;
  audience: Plateia;
  rewound?: boolean;
};

export const films: Film[] = [
  {
    id: "central-do-brasil",
    title: "Central do Brasil",
    year: 1998,
    director: "Walter Salles",
    poster: "2/29/Central_do_Brasil_poster.jpg",
    genre: "Drama",
    tag: "#f2b84b",
    rating: 4.5,
    watched: { date: "2026-12-02", precision: "day" },
    note: "Chorei de novo na cena da carta. Revi com a mãe, que lembrava de ter visto no cinema do bairro.",
    place: "Casa · só o nome",
    audience: "Meu círculo",
    rewound: true,
  },
  {
    id: "cidade-de-deus",
    title: "Cidade de Deus",
    year: 2002,
    director: "Fernando Meirelles e Kátia Lund",
    poster: "1/10/CidadedeDeus.jpg",
    genre: "Ação",
    tag: "#ef476f",
    rating: 5,
    watched: { date: "2026-09-01", precision: "month" },
    note: "Montagem perfeita do começo ao fim. A galinha fugindo continua a melhor abertura.",
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "bacurau",
    title: "Bacurau",
    year: 2019,
    director: "Kleber Mendonça Filho e Juliano Dornelles",
    poster: "6/67/Bacurau_%28filme%29.jpeg",
    genre: "Suspense",
    tag: "#e76f51",
    rating: 4.5,
    watched: { date: "2019-01-01", precision: "year" },
    note: "Cinema na rua, todo mundo gritando junto.",
    place: "Recife · só a cidade",
    audience: "Só eu",
  },
  {
    id: "aquarius",
    title: "Aquarius",
    year: 2016,
    director: "Kleber Mendonça Filho",
    poster: "8/80/Aquarius_%28filme%29.jpg",
    genre: "Drama",
    tag: "#83c5be",
    rating: 4,
    watched: { date: "2017-01-01", precision: "year" },
    note: "Sônia Braga é a cidade.",
    place: null,
    audience: "Só eu",
  },
  {
    id: "auto-da-compadecida",
    title: "O Auto da Compadecida",
    year: 2000,
    director: "Guel Arraes",
    poster: "b/bf/O_auto_da_compadecida.jpg",
    genre: "Comédia",
    tag: "#ffd166",
    rating: 5,
    watched: { date: "2015-01-01", precision: "year" },
    note: "Não sei, só sei que foi assim.",
    place: null,
    audience: "Meu círculo",
    rewound: true,
  },
  {
    id: "que-horas-ela-volta",
    title: "Que Horas Ela Volta?",
    year: 2015,
    director: "Anna Muylaert",
    poster: "7/78/Que_horas_ela_volta_ver3_xlg.jpg",
    genre: "Drama",
    tag: "#90be6d",
    rating: 4.5,
    watched: { date: "2025-08-01", precision: "month" },
    note: "A cena da piscina diz tudo sem dizer nada.",
    place: null,
    audience: "Só eu",
  },
  {
    id: "o-som-ao-redor",
    title: "O Som ao Redor",
    year: 2012,
    director: "Kleber Mendonça Filho",
    poster: "7/74/O_Som_ao_Redor.jpg",
    genre: "Suspense",
    tag: "#a2d2ff",
    rating: 4,
    watched: { date: "2024-03-01", precision: "month" },
    note: "Fiquei ouvindo os cachorros da rua a noite inteira depois.",
    place: null,
    audience: "Só eu",
  },
  {
    id: "eu-tu-eles",
    title: "Eu, Tu, Eles",
    year: 2000,
    director: "Andrucha Waddington",
    poster: "9/93/Eu_Tu_Eles.jpg",
    genre: "Comédia",
    tag: "#f4a261",
    rating: 4,
    watched: { date: "2023-06-01", precision: "month" },
    note: "Trilha do Gil no repeat por uma semana.",
    place: null,
    audience: "Meu círculo",
  },
];
