import type { Metadata } from "next";
import { CancelLink } from "components/composer/CancelLink";
import { Composer } from "components/composer/Composer";
import styles from "components/composer/composer.module.css";
import { Notebook } from "components/notebook/Notebook";
import { listMembers } from "models/circle";
import { requireConsentedViewer } from "models/session";

export const metadata: Metadata = { title: "Novo momento · Quintal" };

export default async function NewMomentPage() {
  const viewer = await requireConsentedViewer();
  const members = await listMembers(viewer);
  return (
    <main className={styles.page}>
      <header className={styles.bar}>
        <CancelLink />
        <h1 className={styles.title}>Novo momento</h1>
        <span />
      </header>
      <Notebook>
        <Composer autoFocus members={members} />
      </Notebook>
    </main>
  );
}
