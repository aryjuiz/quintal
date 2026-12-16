import {
  discoDoModelo,
  filmesDoModelo,
  livrosDoModelo,
} from "components/comodos/doModelo";
import type { ShelfObject } from "components/comodos/tipos";
import type { Viewer } from "models/session";
import { listShelfBooks, listShelfDiscs, listShelfFilms } from "models/shelf";

/** Um objeto do "agora" do perfil: o que a pessoa ouve, lê ou viu por último. */
export type AgoraItem = {
  comodo: "disco" | "livro" | "filme";
  verbo: "Ouvindo" | "Lendo" | "Li por último" | "Vi por último";
  item: ShelfObject;
};

/** O teto do modelo de estante: o livro "lendo" pode estar atrás de leituras mais novas. */
const TODOS = 60;

/**
 * O "agora" de quem olha o próprio perfil: o disco mais novo, o livro que lê
 * (ou o último que leu) e o último filme visto, nessa ordem. O que não existe
 * some. Só lê as estantes do próprio viewer.
 */
export async function findAgora(viewer: Viewer): Promise<AgoraItem[]> {
  const [discs, books, films] = await Promise.all([
    listShelfDiscs(viewer, { limit: 1 }),
    listShelfBooks(viewer, { limit: TODOS }),
    listShelfFilms(viewer, { limit: TODOS }),
  ]);
  const agora: AgoraItem[] = [];

  if (discs[0]) {
    agora.push({
      comodo: "disco",
      verbo: "Ouvindo",
      item: discoDoModelo(discs[0]),
    });
  }

  const lendo = books.find((book) => book.status === "doing");
  const lido = books.find(
    (book) => book.status === "done" || book.status === "again",
  );
  const livro = lendo ?? lido;
  if (livro) {
    const [item] = livrosDoModelo([livro]);
    agora.push({
      comodo: "livro",
      verbo: lendo ? "Lendo" : "Li por último",
      item,
    });
  }

  const filme = films.find(
    (film) => film.status === "done" || film.status === "again",
  );
  if (filme) {
    const [item] = filmesDoModelo([filme]);
    agora.push({ comodo: "filme", verbo: "Vi por último", item });
  }

  return agora;
}
