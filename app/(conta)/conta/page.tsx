import { ArrowLeftIcon, DownloadSimpleIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountForm } from "components/account/DeleteAccountForm";
import { InviteList } from "components/account/InviteList";
import { NewInvite } from "components/account/NewInvite";
import { NewPasskeyForm } from "components/account/NewPasskeyForm";
import { PasskeyList } from "components/account/PasskeyList";
import { PasswordForm } from "components/account/PasswordForm";
import { UsernameForm } from "components/onboarding/UsernameForm";
import styles from "components/profile/profile.module.css";
import { DEFAULT_TZ } from "lib/dates";
import { getPendingDeletion } from "models/account-deletion";
import { canInvite, listInvites } from "models/invite";
import { listPasskeys } from "models/passkey";
import { hasPassword } from "models/password";
import { requireViewer } from "models/session";
import { findUsername } from "models/username";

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
  const inviting = canInvite(viewer);
  const [pending, passkeys, withPassword, invites, username] =
    await Promise.all([
      getPendingDeletion(viewer.id),
      listPasskeys(viewer),
      hasPassword(viewer),
      inviting ? listInvites(viewer) : null,
      findUsername(viewer),
    ]);
  return (
    <main className={styles.page}>
      <Link href="/eu" className={styles.back}>
        <ArrowLeftIcon size={18} aria-hidden="true" />
        Voltar
      </Link>
      <h1 className={styles.name}>Sua conta</h1>

      <section className={styles.section} aria-labelledby="usuario">
        <h2 className={styles.sectionTitle} id="usuario">
          Nome de usuário
        </h2>
        <div className={styles.card}>
          <UsernameForm
            action="change"
            submitLabel="Guardar"
            hint="Como as pessoas te encontram, com um @ na frente. Ao trocar, o nome antigo fica livre para outra pessoa."
            current={username ?? ""}
          />
        </div>
      </section>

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

      {invites && (
        <section className={styles.section} aria-labelledby="convites">
          <h2 className={styles.sectionTitle} id="convites">
            Convites
          </h2>
          <div className={styles.card}>
            <p className={styles.cardText}>
              Cada convite é um link de uso único, válido por 7 dias. Mande por
              onde quiser: quem abre cria a conta com e-mail e senha.
            </p>
            <InviteList
              pending={invites.pending.map((invite) => ({
                id: invite.id,
                created: formatFullDay(invite.createdAt),
                expires: formatFullDay(invite.expiresAt),
              }))}
              used={invites.used.map((invite) => ({
                id: invite.id,
                name: invite.name,
                used: formatFullDay(invite.usedAt),
              }))}
            />
            <NewInvite />
          </div>
        </section>
      )}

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
