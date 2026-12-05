import Image from "next/image";
import { COMODOS } from "lib/comodo";
import type { ShelfDisc } from "models/shelf";
import { ShelfArrival } from "./ShelfArrival";
import styles from "./shelf.module.css";

const SHOWN = 4;

/** Guardar volta para a página na hora; um disco mais velho não "entra". */
const ARRIVAL_WINDOW_MS = 2 * 60 * 1000;

function justCameIn(disc: ShelfDisc): boolean {
  return Date.now() - disc.addedAt.getTime() < ARRIVAL_WINDOW_MS;
}

/**
 * A estante da direita: as últimas capas de pé numa prateleira, a mais nova
 * primeiro (à esquerda), e uma frase dizendo o que entrou. Sem disco, só a
 * frase. A mais nova, se acabou de entrar, chega andando (ShelfArrival).
 */
export function ShelfRail({ discs }: { discs: ShelfDisc[] }) {
  const shown = discs.slice(0, SHOWN);
  const newest = shown[0];
  return (
    <section className={styles.rail} aria-labelledby="estante-titulo">
      <h2 className={styles.heading} id="estante-titulo">
        Entrou na estante
      </h2>
      {newest ? (
        <>
          <ul className={styles.shelf} data-shelf="prateleira">
            {shown.map((disc) => {
              const cover = (
                <Image
                  className={styles.coverImage}
                  src={disc.artworkUrl}
                  alt={`Capa de ${disc.title}`}
                  width={56}
                  height={56}
                  sizes="56px"
                />
              );
              return disc === newest && justCameIn(disc) ? (
                <ShelfArrival key={disc.momentId} coverId={disc.momentId}>
                  {cover}
                </ShelfArrival>
              ) : (
                <li key={disc.momentId} className={styles.cover}>
                  {cover}
                </li>
              );
            })}
          </ul>
          <p className={styles.phrase}>
            <strong className={styles.comodoTitle}>{newest.title}</strong>
            {` entrou na ${COMODOS.disco.room}.`}
          </p>
        </>
      ) : (
        <p className={styles.phrase}>
          O que você ligar a um registro aparece aqui.
        </p>
      )}
    </section>
  );
}
