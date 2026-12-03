import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "components/auth/SignInForm";
import { getViewer } from "models/session";
import formStyles from "components/form.module.css";
import styles from "../publico.module.css";

export const metadata: Metadata = { title: "Entrar · Quintal" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string | string[] }>;
}) {
  if (await getViewer()) redirect("/diario");
  const { erro } = await searchParams;

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="entrar-titulo">
        <p className={styles.wordmark} translate="no">
          Quintal
        </p>
        <h1 className={styles.title} id="entrar-titulo">
          Entrar no Quintal
        </h1>
        {erro === "link-invalido" && (
          <p className={formStyles.error} role="alert">
            Esse link expirou ou já foi usado. Peça um novo.
          </p>
        )}
        <SignInForm />
        <p className={styles.footer}>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de uso</Link>
        </p>
      </section>
    </main>
  );
}
