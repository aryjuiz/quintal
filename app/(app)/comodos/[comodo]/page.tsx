import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { ComodoLinks } from "components/comodo/ComodoLinks";
import { WorkAttachment } from "components/entry/WorkAttachment";
import styles from "components/comodo/comodo.module.css";
import { COMODOS, comodoFromSlug, type Comodo } from "lib/comodo";
import { requireConsentedViewer } from "models/session";
import { listShelfDiscs } from "models/shelf";

type Params = Promise<{ comodo: string }>;

/** O convite de cada Cômodo enquanto ele não tem nada. */
const INVITES: Record<Comodo, string> = {
  livro: "Seus livros aparecem aqui quando você escrever sobre um.",
  filme: "Seus filmes aparecem aqui quando você escrever sobre um.",
  disco:
    "Seus discos aparecem aqui quando você ligar uma música a um registro.",
  foto: "Suas fotos aparecem aqui quando você guardar uma.",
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
 * A página simples de um Cômodo. A Discoteca lista os discos dos registros
 * que a própria pessoa escreveu; as outras convidam a escrever o primeiro.
 */
export default async function ComodoPage({ params }: { params: Params }) {
  const viewer = await requireConsentedViewer();
  const comodo = comodoFromSlug((await params).comodo);
  if (!comodo) notFound();

  const discs =
    comodo === "disco"
      ? await listShelfDiscs(viewer, { limit: DISCOTECA_LIMIT })
      : [];
  const info = COMODOS[comodo];

  return (
    <main
      className={styles.page}
      style={{ "--cor": info.color } as CSSProperties}
    >
      <header className={styles.bar}>
        <h1 className={styles.title}>{info.room}</h1>
      </header>
      <ComodoLinks current={comodo} />
      {discs.length > 0 ? (
        <ul className={styles.discs}>
          {discs.map((disc) => (
            <li key={disc.momentId}>
              <WorkAttachment
                work={{
                  comodo: "disco",
                  title: disc.title,
                  by: disc.artist,
                  coverUrl: disc.artworkUrl,
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.invite}>{INVITES[comodo]}</p>
      )}
    </main>
  );
}
