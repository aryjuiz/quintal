import { ArrowLeftIcon, DownloadSimpleIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountForm } from "components/account/DeleteAccountForm";
import styles from "components/profile/profile.module.css";
import { DEFAULT_TZ } from "lib/dates";
import { getPendingDeletion } from "models/account-deletion";
import { requireViewer } from "models/session";

const formatDay = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    timeZone: DEFAULT_TZ,
  }).format(date);

export const metadata: Metadata = {
  title: "Sua conta · Quintal",
  robots: { index: false },
};

export default async function AccountPage() {
  const viewer = await requireViewer();
  const pending = await getPendingDeletion(viewer.id);
  return (
    <main className={styles.page}>
      <Link href="/eu" className={styles.back}>
        <ArrowLeftIcon size={18} aria-hidden="true" />
        Voltar
      </Link>
      <h1 className={styles.name}>Sua conta</h1>

      <section className={styles.section} aria-labelledby="exportar">
        <h2 className={styles.sectionTitle} id="exportar">
          Exportar
        </h2>
        <div className={styles.card}>
          <p className={styles.cardText}>
            Um arquivo .zip com tudo o que você escreveu, em Markdown e JSON.
          </p>
          {/* Link comum: o navegador baixa o arquivo, sem JavaScript. */}
          <a className={styles.download} href="/api/v1/me/export" download>
            <DownloadSimpleIcon size={20} aria-hidden="true" />
            Baixar meus dados
          </a>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="excluir">
        <h2 className={styles.sectionTitle} id="excluir">
          Excluir conta
        </h2>
        <div className={styles.card}>
          {pending ? (
            <p className={styles.cardText}>
              {`A exclusão está marcada para ${formatDay(pending.scheduledFor)}. Para desistir, toque em Cancelar exclusão no aviso acima.`}
            </p>
          ) : (
            <>
              <p className={styles.cardText}>
                Sua conta e tudo o que você escreveu serão apagados em 7 dias.
                Até lá, é só entrar de novo e tocar em Cancelar exclusão.
              </p>
              <DeleteAccountForm />
            </>
          )}
        </div>
      </section>
    </main>
  );
}
