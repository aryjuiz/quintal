import { LockIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import styles from "./diary.module.css";

/** O diário vazio acolhe e explica a privacidade; não pede para seguir ninguém. */
export function EmptyState() {
  return (
    <section className={styles.empty} aria-labelledby="vazio-titulo">
      <LockIcon
        className={styles.emptyIcon}
        size={28}
        weight="duotone"
        aria-hidden="true"
      />
      <h2 className={styles.emptyTitle} id="vazio-titulo">
        Tudo aqui é privado.
      </h2>
      <p className={styles.emptyText}>
        Seu diário começa vazio e só você lê. Quando quiser, cada momento pode
        ser dividido com quem você escolher.
      </p>
      <figure className={styles.example}>
        <figcaption className={styles.exampleLabel}>Por exemplo</figcaption>
        <blockquote className={styles.exampleText}>
          Acordei antes do despertador e fiquei ouvindo a chuva.
        </blockquote>
      </figure>
      <Link className={styles.primary} href="/diario/novo">
        Escrever meu primeiro momento
      </Link>
    </section>
  );
}
