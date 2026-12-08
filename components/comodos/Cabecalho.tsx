import type { ReactNode } from "react";
import styles from "./comodos.module.css";

/**
 * O topo da folha de um Cômodo: o nome em Literata com a barra de 3 px na
 * cor do cômodo (`--cor`), uma frase curta e, embaixo, o que vier (os links
 * entre os Cômodos, filtros).
 */
export function Cabecalho({
  title,
  phrase,
  children,
}: {
  title: string;
  phrase: string;
  children?: ReactNode;
}) {
  return (
    <header className={styles.top}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.phrase}>{phrase}</p>
      {children}
    </header>
  );
}

/** O fim da lista: as estantes terminam. */
export function Fim({ children }: { children: ReactNode }) {
  return <p className={styles.end}>{children}</p>;
}
