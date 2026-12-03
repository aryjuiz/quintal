// Dados de exemplo da Discoteca. No app, vêm dos momentos de gosto (taste_items + moments).
// Capas: iTunes Search API (entity=album, country=BR), sem chave, com atribuição na tela.

import type { When } from "lib/comodos";
import type { Plateia } from "../compartilhado/Audience";

const MZ = "https://is1-ssl.mzstatic.com/image/thumb";

export type Album = {
  id: string;
  title: string;
  artist: string;
  year: number;
  /** artworkUrl100 da iTunes Search API; o tamanho sai de itunesArtworkUrl. */
  artwork: string;
  /** collectionId, para o link de atribuição. */
  itunesId: number;
  /** Cor do selo do vinil, tirada da capa. */
  label: string;
  listened: When;
  track: string;
  note: string;
  place: string | null;
  audience: Plateia;
};

export const albums: Album[] = [
  {
    id: "clube-da-esquina",
    title: "Clube da Esquina",
    artist: "Milton Nascimento & Lô Borges",
    year: 1972,
    artwork: `${MZ}/Music125/v4/16/fe/be/16febeb7-b081-c66c-a26b-1f7cd097bd45/19UMGIM66061.rgb.jpg/100x100bb.jpg`,
    itunesId: 1473446573,
    label: "#f0c987",
    listened: { date: "2026-11-28", precision: "day" },
    track: "Tudo Que Você Podia Ser",
    note: "Fim de tarde na Pampulha, o disco inteiro sem pular nenhuma.",
    place: "Belo Horizonte · só a cidade",
    audience: "Só eu",
  },
  {
    id: "elis-e-tom",
    title: "Elis & Tom",
    artist: "Elis Regina & Tom Jobim",
    year: 1974,
    artwork: `${MZ}/Music125/v4/f1/6e/0c/f16e0cca-3d7a-bd6c-6695-846b583c53b4/18UMGIM64810.rgb.jpg/100x100bb.jpg`,
    itunesId: 1438430508,
    label: "#fdf6e3",
    listened: { date: "2026-11-29", precision: "day" },
    track: "Águas de Março",
    note: "Pão de fermentação natural e Águas de Março no domingo.",
    place: "Casa · só o nome",
    audience: "Meu círculo",
  },
  {
    id: "acabou-chorare",
    title: "Acabou Chorare",
    artist: "Novos Baianos",
    year: 1972,
    artwork: `${MZ}/Music221/v4/81/f0/78/81f0780b-c2d5-52bd-d80e-0c429eeebc36/196873466569.jpg/100x100bb.jpg`,
    itunesId: 1831607320,
    label: "#ffbe0b",
    listened: { date: "2025-01-01", precision: "year" },
    track: "Preta Pretinha",
    note: "Disco de domingo, com a janela aberta.",
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "transa",
    title: "Transa",
    artist: "Caetano Veloso",
    year: 1972,
    artwork: `${MZ}/Music124/v4/27/12/b2/2712b23f-21d2-7e27-6896-8af0d216509d/00602537065974.rgb.jpg/100x100bb.jpg`,
    itunesId: 1443511751,
    label: "#e5e5e5",
    listened: { date: "2024-07-01", precision: "month" },
    track: "Triste Bahia",
    note: "Londres, saudade e reggae.",
    place: null,
    audience: "Só eu",
  },
  {
    id: "cartola-1976",
    title: "Cartola",
    artist: "Cartola",
    year: 1976,
    artwork: `${MZ}/Music115/v4/3a/2c/02/3a2c021a-40a2-8aae-96cf-2a2a530ec00a/14UMGIM11062.rgb.jpg/100x100bb.jpg`,
    itunesId: 1444042772,
    label: "#d8f3dc",
    listened: { date: "2023-01-01", precision: "year" },
    track: "As Rosas Não Falam",
    note: "Vovó cantava junto, errando a letra de propósito.",
    place: null,
    audience: "Só eu",
  },
  {
    id: "tabua-de-esmeralda",
    title: "A Tábua de Esmeralda",
    artist: "Jorge Ben",
    year: 1974,
    artwork: `${MZ}/Music125/v4/b0/7d/23/b07d2358-9e7b-4dc7-ca5d-b4befa349fab/06UMGIM49335.rgb.jpg/100x100bb.jpg`,
    itunesId: 1444036491,
    label: "#e9c46a",
    listened: { date: "2026-10-01", precision: "month" },
    track: "Os Alquimistas Estão Chegando",
    note: "Faxina de sábado rende o dobro com esse disco.",
    place: null,
    audience: "Meu círculo",
  },
  {
    id: "da-lama-ao-caos",
    title: "Da Lama ao Caos",
    artist: "Chico Science & Nação Zumbi",
    year: 1994,
    artwork: `${MZ}/Music221/v4/69/a4/8b/69a48bad-2a30-14be-f0f4-b72cf8766f25/884977330298.jpg/100x100bb.jpg`,
    itunesId: 402146830,
    label: "#f2e8cf",
    listened: { date: "2022-01-01", precision: "year" },
    track: "A Praieira",
    note: "Manguebeat no último volume.",
    place: "Recife · só a cidade",
    audience: "Só eu",
  },
  {
    id: "sobrevivendo-no-inferno",
    title: "Sobrevivendo no Inferno",
    artist: "Racionais MC's",
    year: 1997,
    artwork: `${MZ}/Music124/v4/54/5a/8d/545a8d92-9f62-c4f7-fdf3-7b073291144c/0.jpg/100x100bb.jpg`,
    itunesId: 1198315004,
    label: "#d4a373",
    listened: { date: "2026-05-01", precision: "month" },
    track: "Diário de um Detento",
    note: "Ouvi com atenção, do começo ao fim, como quem lê.",
    place: null,
    audience: "Só eu",
  },
];
