import type { Metadata } from "next";
import { SearchForm } from "components/search/SearchForm";
import styles from "components/search/page.module.css";
import { requireConsentedViewer } from "models/session";

export const metadata: Metadata = { title: "Busca · Quintal" };

export default async function SearchPage() {
  await requireConsentedViewer();
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Busca</h1>
      <SearchForm />
    </main>
  );
}
