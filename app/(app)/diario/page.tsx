import type { Metadata } from "next";
import styles from "./diario.module.css";

export const metadata: Metadata = { title: "Meu diário · Quintal" };

/** Provisória: a Task 7 traz a linha do tempo. */
export default function DiaryPage() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Meu diário</h1>
    </main>
  );
}
