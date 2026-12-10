import type { Metadata } from "next";
import Link from "next/link";
import { InviteSignUpForm } from "components/auth/InviteSignUpForm";
import formStyles from "components/form.module.css";
import { findValidInvite } from "models/invite";
import { getViewer } from "models/session";
import styles from "../../publico.module.css";

export const metadata: Metadata = {
  title: "Convite · Quintal",
  robots: { index: false },
  // O token vem no endereço: nada desta página vaza no Referer.
  referrer: "no-referrer",
};

/**
 * Quem recebeu um convite cria a conta aqui, com e-mail e senha. Convite
 * usado, vencido, cancelado ou inventado: a mesma frase, sem dizer qual.
 */
export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [viewer, invite] = await Promise.all([
    getViewer(),
    findValidInvite(token),
  ]);

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="convite-titulo">
        <p className={styles.wordmark} translate="no">
          Quintal
        </p>
        {!invite ? (
          <>
            <h1 className={styles.title} id="convite-titulo">
              Convite
            </h1>
            <p className={formStyles.error} role="alert">
              Este convite não vale mais.
            </p>
            <p className={formStyles.notice}>
              Peça um link novo a quem te convidou. Se você já tem conta, é só
              entrar.
            </p>
            <Link className={formStyles.textButton} href="/entrar">
              Entrar
            </Link>
          </>
        ) : viewer ? (
          <>
            <h1 className={styles.title} id="convite-titulo">
              Você já está no Quintal
            </h1>
            <p className={formStyles.notice}>
              Este convite é para outra pessoa. Ele continua valendo para quem
              recebeu o link.
            </p>
            <Link className={formStyles.textButton} href="/diario">
              Ir para o diário
            </Link>
          </>
        ) : (
          <>
            <h1 className={styles.title} id="convite-titulo">
              {invite.inviterName
                ? `${invite.inviterName} te convidou para o Quintal`
                : "Você recebeu um convite para o Quintal"}
            </h1>
            <p className={formStyles.notice}>
              Um diário em que cada página escolhe quem pode ler. Tudo nasce só
              seu.
            </p>
            <InviteSignUpForm token={token} />
          </>
        )}
        <p className={styles.footer}>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de uso</Link>
        </p>
      </section>
    </main>
  );
}
