import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "components/auth/ResetPasswordForm";
import formStyles from "components/form.module.css";
import styles from "../../publico.module.css";

export const metadata: Metadata = {
  title: "Senha nova · Quintal",
  robots: { index: false },
  // O token vem no endereço: nada desta página vaza no Referer.
  referrer: "no-referrer",
};

/**
 * Destino do link de senha nova. O Better Auth confere o link antes e manda
 * para cá com `?token=` (válido) ou `?error=INVALID_TOKEN`.
 */
export default async function NewPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
}) {
  const { token, error } = await searchParams;
  const valid = typeof token === "string" && token !== "" && !error;

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="senha-titulo">
        <p className={styles.wordmark} translate="no">
          Quintal
        </p>
        <h1 className={styles.title} id="senha-titulo">
          Senha nova
        </h1>
        {valid ? (
          <ResetPasswordForm token={token} />
        ) : (
          <>
            <p className={formStyles.error} role="alert">
              Este link venceu ou já foi usado.
            </p>
            <Link className={formStyles.textButton} href="/entrar">
              Pedir outro em Entrar
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
