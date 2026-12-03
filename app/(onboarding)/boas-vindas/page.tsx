import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WelcomeForm } from "components/onboarding/WelcomeForm";
import { missingConsents } from "models/consent";
import { requireViewer } from "models/session";
import styles from "components/onboarding/welcome.module.css";

export const metadata: Metadata = { title: "Boas-vindas · Quintal" };

export default async function WelcomePage() {
  const viewer = await requireViewer();
  if ((await missingConsents(viewer.id)).length === 0) redirect("/diario");

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="boas-vindas-titulo">
        <p className={styles.wordmark} translate="no">
          Quintal
        </p>
        <h1 className={styles.title} id="boas-vindas-titulo">
          Antes de começar
        </h1>
        <WelcomeForm defaultName={viewer.name} />
      </section>
    </main>
  );
}
