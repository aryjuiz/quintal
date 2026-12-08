// Dados de exemplo do protótipo. No app, vêm dos momentos de gosto (taste_items + moments).
// Capas: Open Library (covers.openlibrary.org), com atribuição na tela.

export type ShelfStatus = "li" | "lendo" | "quero";

export type ShelfBook = {
  id: string;
  title: string;
  author: string;
  coverId: number;
  status: ShelfStatus;
  rating: number | null;
  readOn: string;
  note: string | null;
  song: string | null;
  place: string | null;
  audience: "Só eu" | "Meu círculo";
};

export const coverUrl = (coverId: number, size: "M" | "L" = "L") =>
  `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;

export const books: ShelfBook[] = [
  {
    id: "torto-arado",
    title: "Torto Arado",
    author: "Itamar Vieira Junior",
    coverId: 12369648,
    status: "li",
    rating: 5,
    readOn: "2 de dezembro de 2026",
    note: "Bibiana e Belonísia não saem da minha cabeça. Terminei de madrugada, com o café já frio.",
    song: "Trem das Cores — Caetano Veloso",
    place: "Casa, só o nome",
    audience: "Meu círculo",
  },
  {
    id: "vidas-secas",
    title: "Vidas Secas",
    author: "Graciliano Ramos",
    coverId: 14158825,
    status: "li",
    rating: 4.5,
    readOn: "novembro de 2026",
    note: "Baleia me quebrou de novo.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "avesso-da-pele",
    title: "O Avesso da Pele",
    author: "Jeferson Tenório",
    coverId: 12769862,
    status: "li",
    rating: 5,
    readOn: "agosto de 2026",
    note: "Livro que precisa ser lido em voz alta.",
    song: null,
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "quarto-de-despejo",
    title: "Quarto de Despejo",
    author: "Carolina Maria de Jesus",
    coverId: 15203400,
    status: "lendo",
    rating: null,
    readOn: "desde novembro de 2026",
    note: "Cada página pesa.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "dom-casmurro",
    title: "Dom Casmurro",
    author: "Machado de Assis",
    coverId: 647501,
    status: "li",
    rating: 4.5,
    readOn: "2019",
    note: "Capitu traiu? Sigo sem saber.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "macunaima",
    title: "Macunaíma",
    author: "Mário de Andrade",
    coverId: 6921967,
    status: "li",
    rating: 4,
    readOn: "2018",
    note: "Ai, que preguiça!",
    song: null,
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "ensaio-cegueira",
    title: "Ensaio sobre a Cegueira",
    author: "José Saramago",
    coverId: 10482411,
    status: "li",
    rating: 4,
    readOn: "2020",
    note: "Li durante a pandemia. Má ideia, ótimo livro.",
    song: null,
    place: null,
    audience: "Só eu",
  },
  {
    id: "cem-anos",
    title: "Cem Anos de Solidão",
    author: "Gabriel García Márquez",
    coverId: 4918600,
    status: "quero",
    rating: null,
    readOn: "na lista desde 2025",
    note: null,
    song: null,
    place: null,
    audience: "Só eu",
  },
];
