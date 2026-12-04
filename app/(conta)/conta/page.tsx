import { ArrowLeftIcon, DownloadSimpleIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import styles from "components/profile/profile.module.css";
import { requireViewer } from "models/session";

export const metadata: Metadata = {
  title: "Sua conta · Quintal",
  robots: { index: false },
};

export default async function AccountPage() {
  await requireViewer();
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
    </main>
  );
}
