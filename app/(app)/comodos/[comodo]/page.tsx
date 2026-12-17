import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ComodoLinks } from "components/comodo/ComodoLinks";
import { Cabecalho, Fim } from "components/comodos/Cabecalho";
import { Convite } from "components/comodos/Convite";
import {
  discoDoModelo,
  filmesDoModelo,
  livrosDoModelo,
} from "components/comodos/doModelo";
import {
  BibliotecaViva,
  DiscotecaViva,
  LocadoraViva,
} from "components/comodos/luz/Estantes";
import { cookieDaLuz, lerCookieDaLuz } from "components/comodos/luz/luzes";
import styles from "components/comodos/comodos.module.css";
import { COMODOS, comodoFromSlug, type Comodo } from "lib/comodo";
import { requireConsentedViewer } from "models/session";
import { listShelfBooks, listShelfDiscs, listShelfFilms } from "models/shelf";

type Params = Promise<{ comodo: string }>;

/** A frase curta de cada Cômodo, embaixo do nome. */
const PHRASES: Record<Comodo, string> = {
  livro: "Os livros dos seus registros, de pé na prateleira.",
  filme: "Os filmes dos seus registros, por corredor.",
  disco: "Os discos dos seus registros. Toque num para pôr na vitrola.",
  foto: "As fotos dos seus registros, penduradas no varal.",
};

const SHELF_LIMIT = 60;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const comodo = comodoFromSlug((await params).comodo);
  return { title: comodo ? `${COMODOS[comodo].room} · Quintal` : "Quintal" };
}

/**
 * Um Cômodo: só o que a própria pessoa escreveu, pelo predicado de
 * visibilidade do modelo. Discoteca, Biblioteca e Locadora já têm os
 * dados; o Varal chega com as fotos (M4). Até lá, e em cômodo vazio, o
 * convite.
 */
export default async function ComodoPage({ params }: { params: Params }) {
  const viewer = await requireConsentedViewer();
  const comodo = comodoFromSlug((await params).comodo);
  if (!comodo) notFound();

  const [discs, books, films] = await Promise.all([
    comodo === "disco"
      ? listShelfDiscs(viewer, { limit: SHELF_LIMIT })
      : Promise.resolve([]),
    comodo === "livro"
      ? listShelfBooks(viewer, { limit: SHELF_LIMIT })
      : Promise.resolve([]),
    comodo === "filme"
      ? listShelfFilms(viewer, { limit: SHELF_LIMIT })
      : Promise.resolve([]),
  ]);
  const info = COMODOS[comodo];
  // A luz escolhida fica no cookie do aparelho: a sala já chega acesa.
  const luz =
    comodo === "foto"
      ? {}
      : (lerCookieDaLuz(
          comodo,
          (await cookies()).get(cookieDaLuz(comodo))?.value,
        ) ?? {});

  return (
    <main
      className={styles.page}
      style={{ "--cor": info.color } as CSSProperties}
    >
      <Cabecalho title={info.room} phrase={PHRASES[comodo]}>
        <ComodoLinks current={comodo} />
      </Cabecalho>
      {discs.length > 0 ? (
        <>
          <DiscotecaViva discs={discs.map(discoDoModelo)} {...luz} />
          <Fim>Fim da Discoteca. Escolha outro lado.</Fim>
        </>
      ) : books.length > 0 ? (
        <>
          <BibliotecaViva books={livrosDoModelo(books)} {...luz} />
          <Fim>Fim da estante.</Fim>
        </>
      ) : films.length > 0 ? (
        <>
          <LocadoraViva films={filmesDoModelo(films)} {...luz} />
          <Fim>Fim dos corredores.</Fim>
        </>
      ) : (
        <Convite comodo={comodo} />
      )}
    </main>
  );
}
