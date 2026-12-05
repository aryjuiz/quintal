import { ClockCountdownIcon } from "@phosphor-icons/react/ssr";
import { cancelDeletionAction } from "app/(conta)/conta/actions";
import { daysUntil, getPendingDeletion } from "models/account-deletion";
import { getViewer } from "models/session";
import styles from "./account.module.css";

/**
 * Aviso de exclusão marcada, com o botão que a desfaz. Entrar de novo não
 * cancela sozinho: a pessoa decide aqui. Sem pedido pendente, nada aparece.
 */
export async function DeletionBanner() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const pending = await getPendingDeletion(viewer.id);
  if (!pending) return null;
  const days = daysUntil(pending.scheduledFor);

  return (
    <section className={styles.banner} aria-label="Exclusão da conta">
      <ClockCountdownIcon
        className={styles.bannerIcon}
        size={22}
        aria-hidden="true"
      />
      <p className={styles.bannerText} role="status">
        {`Sua conta será excluída em ${days} ${days === 1 ? "dia" : "dias"}.`}
      </p>
      <form action={cancelDeletionAction}>
        <button className={styles.cancel} type="submit">
          Cancelar exclusão
        </button>
      </form>
    </section>
  );
}
