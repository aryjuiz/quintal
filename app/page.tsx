import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "models/session";
import styles from "./page.module.css";

export default async function Home() {
  if (await getViewer()) redirect("/diario");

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
        <p className={styles.actions}>
          <Link className={styles.enter} href="/entrar">
            Entrar
          </Link>
        </p>
      </section>
    </main>
  );
}
