import { ArrowLeftIcon, DownloadSimpleIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountForm } from "components/account/DeleteAccountForm";
import { NewPasskeyForm } from "components/account/NewPasskeyForm";
import { PasskeyList } from "components/account/PasskeyList";
import { PasswordForm } from "components/account/PasswordForm";
import styles from "components/profile/profile.module.css";
import { DEFAULT_TZ } from "lib/dates";
import { getPendingDeletion } from "models/account-deletion";
import { listPasskeys } from "models/passkey";
import { hasPassword } from "models/password";
import { requireViewer } from "models/session";

const formatDay = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    timeZone: DEFAULT_TZ,
  }).format(date);

const formatFullDay = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: DEFAULT_TZ,
  }).format(date);

export const metadata: Metadata = {
  title: "Sua conta · Quintal",
  robots: { index: false },
};

export default async function AccountPage() {
  const viewer = await requireViewer();
  const [pending, passkeys, withPassword] = await Promise.all([
    getPendingDeletion(viewer.id),
    listPasskeys(viewer),
    hasPassword(viewer),
  ]);
  return (
    <main className={styles.page}>
      <Link href="/eu" className={styles.back}>
        <ArrowLeftIcon size={18} aria-hidden="true" />
        Voltar
      </Link>
      <h1 className={styles.name}>Sua conta</h1>

      <section className={styles.section} aria-labelledby="passkeys">
        <h2 className={styles.sectionTitle} id="passkeys">
          Passkeys
        </h2>
        <div className={styles.card}>
          <p className={styles.cardText}>
            Entre sem esperar o e-mail: a passkey usa o desbloqueio do aparelho,
            com digital, rosto ou senha. O link por e-mail continua valendo.
          </p>
          <PasskeyList
            passkeys={passkeys.map((passkey) => ({
              id: passkey.id,
              name: passkey.name,
              created: formatFullDay(passkey.createdAt),
            }))}
          />
          <NewPasskeyForm />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="senha">
        <h2 className={styles.sectionTitle} id="senha">
          Senha
        </h2>
        <div className={styles.card}>
          <p className={styles.cardText}>
            {withPassword
              ? "Para trocar, digite a senha atual e a nova. Os outros aparelhos saem da conta."
              : "Entre com e-mail e senha quando quiser. O link por e-mail e a passkey continuam valendo."}
          </p>
          <PasswordForm email={viewer.email} hasPassword={withPassword} />
        </div>
      </section>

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
