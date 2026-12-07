import type { ReactNode } from "react";
import publico from "app/(publico)/publico.module.css";
import styles from "./system.module.css";

/** Cartão calmo para as telas em que algo não deu certo; `actions` são as saídas. */
export function SystemPage({
  title,
  text,
  actions,
}: {
  title: string;
  text: string;
  actions: ReactNode;
}) {
  return (
    <main className={publico.main}>
      <section className={publico.card} aria-labelledby="sistema-titulo">
        <p className={publico.wordmark} translate="no">
          Quintal
        </p>
        <h1 className={publico.title} id="sistema-titulo">
          {title}
        </h1>
        <p className={styles.text}>{text}</p>
        <div className={styles.actions}>{actions}</div>
      </section>
    </main>
  );
}

export { styles as systemStyles };
