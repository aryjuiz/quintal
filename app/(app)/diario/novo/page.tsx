import type { Metadata } from "next";
import Link from "next/link";
import { Composer } from "components/composer/Composer";
import styles from "components/composer/composer.module.css";
import { requireConsentedViewer } from "models/session";

export const metadata: Metadata = { title: "Novo momento · Quintal" };

export default async function NewMomentPage() {
  await requireConsentedViewer();
  return (
    <main className={styles.page}>
      <header className={styles.bar}>
        <Link className={styles.cancel} href="/diario">
          Cancelar
        </Link>
        <h1 className={styles.title}>Novo momento</h1>
        <span />
      </header>
      <Composer />
    </main>
  );
}
