import type { CSSProperties } from "react";
import Link from "next/link";
import { COMODOS, comodoHref, type Comodo } from "lib/comodo";
import styles from "./links.module.css";

const ORDER: Comodo[] = ["livro", "filme", "disco", "foto"];

/**
 * Os quatro Cômodos numa fileira, no alto de cada página de Cômodo. No
 * celular o menu lateral some e a barra de baixo leva só à Discoteca; é por
 * aqui que se chega aos outros. A cor é um traço sob o nome, nunca sozinha.
 */
export function ComodoLinks({ current }: { current: Comodo }) {
  return (
    <nav aria-label="Seus cômodos" className={styles.nav}>
      <ul className={styles.list}>
        {ORDER.map((comodo) => (
          <li key={comodo}>
            <Link
              className={styles.link}
              style={{ "--cor": COMODOS[comodo].color } as CSSProperties}
              href={comodoHref(comodo)}
              aria-current={comodo === current ? "page" : undefined}
            >
              {COMODOS[comodo].room}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
