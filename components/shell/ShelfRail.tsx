import Image from "next/image";
import { COMODOS } from "lib/comodo";
import type { ShelfDisc } from "models/shelf";
import styles from "./shelf.module.css";

const SHOWN = 4;

/**
 * A estante da direita: as últimas capas de pé numa prateleira, a mais nova
 * primeiro, e uma frase dizendo o que entrou. Sem disco, só a frase.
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
            {shown.map((disc) => (
              <li key={disc.momentId} className={styles.cover}>
                <Image
                  className={styles.coverImage}
                  src={disc.artworkUrl}
                  alt={`Capa de ${disc.title}`}
                  width={56}
                  height={56}
                  sizes="56px"
                />
              </li>
            ))}
          </ul>
          <p className={styles.phrase}>
            {`${newest.title} entrou na ${COMODOS.disco.room}.`}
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
