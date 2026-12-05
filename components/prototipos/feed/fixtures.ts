import type { EntryData } from "components/entry/Entry";
import type { ShellPerson } from "components/shell/SideMenu";
import { COMODOS } from "lib/comodo";
import type { ShelfDisc } from "models/shelf";

/*
 * Dados fixos do protótipo do feed, os mesmos do rascunho aprovado. Capas do
 * Open Library e da Apple Music; fotos e rostos do Wikimedia Commons, em
 * miniaturas de degrau (250, 500, 960). O pôster de Central do Brasil é da
 * Wikipédia, de uso restrito: vale só aqui, no protótipo.
 */

const COMMONS = "https://upload.wikimedia.org/wikipedia/commons/thumb";
const LIA_FACE = `${COMMONS}/6/67/Igreja_de_S%C3%A3o_Francisco_de_Assis_-_Lagoa_da_Pampulha.jpg/250px-Igreja_de_S%C3%A3o_Francisco_de_Assis_-_Lagoa_da_Pampulha.jpg`;
const MZSTATIC = "https://is1-ssl.mzstatic.com/image/thumb";
const CLUBE_DA_ESQUINA = `Music125/v4/16/fe/be/16febeb7-b081-c66c-a26b-1f7cd097bd45/19UMGIM66061.rgb.jpg`;

/** O "hoje" do protótipo: a quinta do rascunho, para a margem não mudar. */
export const FEED_TODAY = "2026-12-04";

export const FEED_PERSON: ShellPerson = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Ary",
  diaryTitle: "Um caderno de coisas boas",
};

const ownBook: EntryData = {
  id: "proto-livro",
  author: { kind: "own" },
  time: { iso: "2026-12-05T01:14:00.000Z", text: "22:14" },
  audience: "private",
  body: "Terminei Torto Arado no ônibus e fiquei parado no ponto final sem conseguir descer.",
  work: {
    comodo: "livro",
    title: "Torto Arado",
    by: "Itamar Vieira Junior",
    year: 2019,
    coverUrl: "https://covers.openlibrary.org/b/id/12369648-M.jpg",
    rating: 5,
    shelf: "Lidos",
    href: `/comodos/${COMODOS.livro.slug}`,
  },
};

const liaFilm: EntryData = {
  id: "proto-filme-lia",
  author: { kind: "friend", name: "Lia Moreira", avatarUrl: LIA_FACE },
  time: { iso: "2026-12-04T23:40:00.000Z", text: "20:40" },
  audience: "circle",
  body: "Revi depois de dez anos. A carta no fim continua me desmontando.",
  work: {
    comodo: "filme",
    title: "Central do Brasil",
    by: "Walter Salles",
    year: 1998,
    coverUrl:
      "https://upload.wikimedia.org/wikipedia/pt/2/29/Central_do_Brasil_poster.jpg",
    rating: 4.5,
  },
  destination: "Na Locadora da Lia",
  replies: [
    {
      name: FEED_PERSON.name,
      avatarUrl: null,
      text: "Vamos ver juntos no cineclube?",
      isViewer: true,
    },
    { name: "Lia", avatarUrl: LIA_FACE, text: "Quinta. Eu levo o lenço." },
  ],
  actions: ["reply", "save", "want"],
};

const ownDisc: EntryData = {
  id: "proto-disco",
  author: { kind: "own" },
  time: { iso: "2026-12-04T21:05:00.000Z", text: "18:05" },
  audience: "circle",
  body: "Chuva fina, café passado e o disco inteiro sem pular nenhuma.",
  work: {
    comodo: "disco",
    title: "Clube da Esquina",
    by: "Milton Nascimento e Lô Borges",
    year: 1972,
    coverUrl: `${MZSTATIC}/${CLUBE_DA_ESQUINA}/400x400bb.jpg`,
    href: `/comodos/${COMODOS.disco.slug}`,
  },
};

const cineclubePost: EntryData = {
  id: "proto-grupo",
  author: {
    kind: "group",
    name: "Cineclube da quinta",
    mark: "C",
    color: "filme",
    byline: "Caio escreveu",
  },
  time: { iso: "2026-12-04T16:30:00.000Z", text: "13:30" },
  audience: "group",
  body: "Quinta que vem: Bacurau, 20h, na casa da Bia. Tragam cadeira e um prato.",
  actions: ["reply", "want"],
};

const lencoisPhotos: EntryData = {
  id: "proto-fotos",
  author: { kind: "own" },
  time: { iso: "2026-12-04T00:50:00.000Z", text: "21:50" },
  audience: "private",
  place: "Lençóis Maranhenses",
  body: "Depois da chuva as lagoas ficam desse verde. Ainda tem areia na mochila.",
  photos: [
    {
      src: `${COMMONS}/a/a7/Len%C3%A7%C3%B3is_Maranhenses_2018.jpg/960px-Len%C3%A7%C3%B3is_Maranhenses_2018.jpg`,
      alt: "Dunas com lagoas",
    },
    {
      src: `${COMMONS}/8/84/Parque_Nacional_Chapada_Diamantina_Rafael_Cristo_Watanabe_04.jpg/500px-Parque_Nacional_Chapada_Diamantina_Rafael_Cristo_Watanabe_04.jpg`,
      alt: "Serra ao pôr do sol",
    },
    {
      src: `${COMMONS}/d/df/MARCIO_FILHO_ITACARE_CIDADE_ITACARE_BAHIA_%2840933336562%29.jpg/500px-MARCIO_FILHO_ITACARE_CIDADE_ITACARE_BAHIA_%2840933336562%29.jpg`,
      alt: "Praia vista do alto",
    },
  ],
  photosMore: 4,
  destination: COMODOS.foto.destination("Viagens"),
};

const idea: EntryData = {
  id: "proto-ideia",
  author: { kind: "own" },
  time: { iso: "2026-12-03T11:12:00.000Z", text: "08:12" },
  audience: "private",
  idea: true,
  body: "Um varal de fotos no quintal de casa, com prendedor de madeira. Uma foto por semana.",
};

export const FEED_FIXTURES: {
  days: { key: string; entries: EntryData[] }[];
} = {
  days: [
    { key: "2026-12-04", entries: [ownBook, liaFilm, ownDisc, cineclubePost] },
    { key: "2026-12-03", entries: [lencoisPhotos, idea] },
  ],
};

const disc = (
  momentId: string,
  title: string,
  artist: string,
  artwork: string,
  addedAt: Date,
): ShelfDisc => ({
  momentId,
  title,
  artist,
  artworkUrl: `${MZSTATIC}/${artwork}/200x200bb.jpg`,
  addedAt,
});

/**
 * Os discos da estante, o mais novo primeiro. Clube da Esquina entra "agora",
 * para `?salvo=1` mostrar a capa chegando na prateleira.
 */
export function feedShelf(now: Date): ShelfDisc[] {
  return [
    disc(
      "proto-disco",
      "Clube da Esquina",
      "Milton Nascimento e Lô Borges",
      CLUBE_DA_ESQUINA,
      now,
    ),
    disc(
      "proto-disco-elis",
      "Elis & Tom",
      "Elis Regina e Tom Jobim",
      "Music125/v4/f1/6e/0c/f16e0cca-3d7a-bd6c-6695-846b583c53b4/18UMGIM64810.rgb.jpg",
      new Date("2026-11-28T22:00:00.000Z"),
    ),
    disc(
      "proto-disco-novos-baianos",
      "Acabou Chorare",
      "Novos Baianos",
      "Music221/v4/81/f0/78/81f0780b-c2d5-52bd-d80e-0c429eeebc36/196873466569.jpg",
      new Date("2026-11-20T22:00:00.000Z"),
    ),
    disc(
      "proto-disco-chico",
      "Construção",
      "Chico Buarque",
      "Music125/v4/c5/de/62/c5de62c4-50a9-bc0a-1cb3-3836e7e0eb0e/06UMGIM31536.rgb.jpg",
      new Date("2026-11-12T22:00:00.000Z"),
    ),
  ];
}
