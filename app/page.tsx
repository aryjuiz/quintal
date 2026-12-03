import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <section className={styles.card}>
        <h1 className={styles.wordmark} translate="no">
          Quintal
        </h1>
        <p className={styles.text}>
          Em construção. Um diário de momentos e gostos, que você divide só com
          quem escolher.
        </p>
      </section>
    </main>
  );
}
