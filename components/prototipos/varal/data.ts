// Dados de exemplo do Varal. No app, vêm das fotos dos momentos (M4), sem EXIF nem GPS.
// Fotos: Wikimedia Commons, só lugares (nenhuma pessoa identificável), com autor e licença.

import type { When } from "components/comodos/formato";
import type { Plateia } from "../compartilhado/Audience";

export type Photo = {
  id: string;
  /** Caminho no Commons ("a/ab/Arquivo.jpg"); a miniatura sai de commonsThumbUrl. */
  file: string;
  caption: string;
  taken: When;
  place: string;
  text: string;
  audience: Plateia;
  /** Inclinação no varal, em graus. */
  tilt: number;
  credit: { author: string; license: string };
};

export const photos: Photo[] = [
  {
    id: "pampulha",
    file: "6/67/Igreja_de_São_Francisco_de_Assis_-_Lagoa_da_Pampulha.jpg",
    caption: "Pampulha, fim de tarde",
    taken: { date: "2026-11-28", precision: "day" },
    place: "Belo Horizonte, só a cidade",
    text: "Volta inteira na lagoa a pé. Prometemos voltar todo mês.",
    audience: "Só eu",
    tilt: -4,
    credit: { author: "Sarah and Iain", license: "CC BY 2.0" },
  },
  {
    id: "paraty",
    file: "c/c5/Museu_de_Arte_Sacra_de_Paraty_01.jpg",
    caption: "Paraty, Santa Rita",
    taken: { date: "2026-10-12", precision: "day" },
    place: "Paraty, só a cidade",
    text: "A luz da manhã ali é outra coisa. Café na praça antes de todo mundo acordar.",
    audience: "Meu círculo",
    tilt: 3,
    credit: { author: "Ministério da Cultura", license: "CC BY 2.0" },
  },
  {
    id: "ouro-preto",
    file: "d/d8/Ouro_Preto,_Brazil,_2011_(cropped).jpg",
    caption: "Ouro Preto do mirante",
    taken: { date: "2026-07-01", precision: "month" },
    place: "Ouro Preto, só a cidade",
    text: "Ladeira molhada, café quente e as torres aparecendo uma por uma.",
    audience: "Só eu",
    tilt: -2,
    credit: { author: "Rosino", license: "CC BY-SA 2.0" },
  },
  {
    id: "lencois",
    file: "a/a7/Lençóis_Maranhenses_2018.jpg",
    caption: "Lençóis depois da chuva",
    taken: { date: "2026-06-01", precision: "month" },
    place: "Barreirinhas, só a cidade",
    text: "As lagoas só existem por uns meses. Ainda bem que deu tempo.",
    audience: "Meu círculo",
    tilt: 5,
    credit: { author: "Julius Dadalti", license: "CC BY-SA 4.0" },
  },
  {
    id: "itacare",
    file: "d/df/MARCIO_FILHO_ITACARE_CIDADE_ITACARE_BAHIA_(40933336562).jpg",
    caption: "Itacaré lá de cima",
    taken: { date: "2026-01-01", precision: "month" },
    place: "Itacaré, só a cidade",
    text: "Água morna, livro na sombra e os barquinhos parados.",
    audience: "Só eu",
    tilt: -3,
    credit: { author: "MTur Destinos", license: "Domínio público" },
  },
  {
    id: "chapada",
    file: "8/84/Parque_Nacional_Chapada_Diamantina_Rafael_Cristo_Watanabe_04.jpg",
    caption: "Chapada, pôr do sol",
    taken: { date: "2025-09-01", precision: "month" },
    place: "Lençóis (BA), só a cidade",
    text: "Subimos o Pai Inácio sem fôlego e descemos sem palavras.",
    audience: "Só eu",
    tilt: 2,
    credit: { author: "Rafael Cristo Watanabe", license: "CC BY-SA 4.0" },
  },
  {
    id: "rio",
    file: "f/fc/Vista_do_Morro_Dona_Marta.jpg",
    caption: "Rio, do Dona Marta",
    taken: { date: "2025-03-01", precision: "month" },
    place: "Rio de Janeiro, só a cidade",
    text: "O Pão de Açúcar parece de mentira daqui.",
    audience: "Meu círculo",
    tilt: -5,
    credit: { author: "Ccarelo", license: "CC BY-SA 3.0" },
  },
];
