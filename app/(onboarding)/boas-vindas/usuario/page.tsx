import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UsernameForm } from "components/onboarding/UsernameForm";
import { requireConsentedViewerWithoutUsername } from "models/session";
import { findUsername } from "models/username";
import styles from "components/onboarding/welcome.module.css";

export const metadata: Metadata = { title: "Seu nome de usuário · Quintal" };

export default async function UsernamePage() {
  const viewer = await requireConsentedViewerWithoutUsername();
  if (await findUsername(viewer)) redirect("/diario");

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="usuario-titulo">
        <p className={styles.wordmark} translate="no">
          Quintal
        </p>
        <h1 className={styles.title} id="usuario-titulo">
          Escolha seu nome de usuário
        </h1>
        <UsernameForm
          action="choose"
          submitLabel="Continuar"
          hint="É como as pessoas te encontram, com um @ na frente. Dá para trocar depois em Sua conta."
        />
      </section>
    </main>
  );
}
