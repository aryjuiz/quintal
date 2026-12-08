import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { ComodoLinks } from "components/comodo/ComodoLinks";
import { Cabecalho, Fim } from "components/comodos/Cabecalho";
import { Convite } from "components/comodos/Convite";
import { Discoteca } from "components/comodos/discoteca/Discoteca";
import { discoDoModelo } from "components/comodos/doModelo";
import styles from "components/comodos/comodos.module.css";
import { COMODOS, comodoFromSlug, type Comodo } from "lib/comodo";
import { requireConsentedViewer } from "models/session";
import { listShelfDiscs } from "models/shelf";

type Params = Promise<{ comodo: string }>;

/** A frase curta de cada Cômodo, embaixo do nome. */
const PHRASES: Record<Comodo, string> = {
  livro: "Os livros dos seus registros, de pé na prateleira.",
  filme: "Os filmes dos seus registros, por corredor.",
  disco: "Os discos dos seus registros. Toque num para pôr na vitrola.",
  foto: "As fotos dos seus registros, penduradas no varal.",
};

const DISCOTECA_LIMIT = 60;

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
 * visibilidade do modelo. A Discoteca já tem os discos; Biblioteca e
 * Locadora chegam com a M2, e o Varal com as fotos (M4). Até lá, o convite.
 */
export default async function ComodoPage({ params }: { params: Params }) {
  const viewer = await requireConsentedViewer();
  const comodo = comodoFromSlug((await params).comodo);
  if (!comodo) notFound();

  const discs =
    comodo === "disco"
      ? (await listShelfDiscs(viewer, { limit: DISCOTECA_LIMIT })).map(
          discoDoModelo,
        )
      : [];
  const info = COMODOS[comodo];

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
          <Discoteca discs={discs} />
          <Fim>Fim da Discoteca. Escolha outro lado.</Fim>
        </>
      ) : (
        <Convite comodo={comodo} />
      )}
    </main>
  );
}
