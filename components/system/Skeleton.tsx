import styles from "./skeleton.module.css";

/** Sinal de que a página está chegando; sem texto, o leitor de tela segue na rota. */
export function Skeleton() {
  return (
    <div className={styles.page} aria-hidden="true">
      <div className={`${styles.block} ${styles.title}`} />
      <div className={`${styles.block} ${styles.card}`} />
      <div className={`${styles.block} ${styles.card}`} />
      <div className={`${styles.block} ${styles.card}`} />
    </div>
  );
}
