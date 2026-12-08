/**
 * Um objeto de estante, do jeito que os Cômodos desenham: disco, livro ou
 * filme. A página monta a partir do modelo (ShelfDisc e, na M2, ShelfBook e
 * ShelfFilm); o protótipo, a partir de dados fixos. Datas já vêm escritas,
 * para o servidor e o navegador mostrarem o mesmo texto.
 */
export type ShelfObject = {
  id: string;
  title: string;
  /** Artista, autoria ou direção; null quando não se sabe. */
  by: string | null;
  year?: number | null;
  coverUrl: string | null;
  /** "4 de dezembro de 2026": quando entrou na estante. */
  addedLabel?: string;
  /** O dia do registro no diário. */
  dayHref?: string;
  rating?: number | null;
  /** "Lendo", "Li", "Reli": o estado em palavras. */
  status?: string;
  /** O começo do que a pessoa escreveu. */
  note?: string | null;
  /** O corredor da Locadora ou a prateleira da Biblioteca. */
  group?: string | null;
  /** Crédito da imagem, só nos protótipos. */
  credit?: string;
};

/** "Milton Nascimento, 1972", só um dos dois, ou nada. Sem ponto do meio. */
export const byLine = (item: ShelfObject) =>
  [item.by, item.year].filter(Boolean).join(", ");

/** "Torto Arado, Itamar Vieira Junior" ou só o título: o nome do objeto. */
export const nomeDoObjeto = (item: ShelfObject) =>
  item.by ? `${item.title}, ${item.by}` : item.title;
