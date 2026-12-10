import { cancelInviteAction } from "app/(conta)/conta/invite-actions";
import styles from "./passkeys.module.css";

export type PendingInvite = { id: string; created: string; expires: string };
export type UsedInvite = { id: string; name: string; used: string };

/**
 * Os convites de quem gerou: os que ainda valem (com Cancelar) e os que já
 * viraram conta. O link nunca aparece aqui: ele só existe na hora de gerar.
 */
export function InviteList({
  pending,
  used,
}: {
  pending: PendingInvite[];
  used: UsedInvite[];
}) {
  if (pending.length === 0 && used.length === 0) {
    return <p className={styles.empty}>Nenhum convite ainda.</p>;
  }
  return (
    <ul className={styles.list}>
      {pending.map((invite) => (
        <li className={styles.item} key={invite.id}>
          <div className={styles.about}>
            <p className={styles.name}>{`Gerado em ${invite.created}`}</p>
            <p className={styles.date}>{`Vale até ${invite.expires}`}</p>
          </div>
          <form action={cancelInviteAction}>
            <input type="hidden" name="id" value={invite.id} />
            <button
              className={styles.remove}
              type="submit"
              aria-label={`Cancelar convite gerado em ${invite.created}`}
            >
              Cancelar convite
            </button>
          </form>
        </li>
      ))}
      {used.map((invite) => (
        <li className={styles.item} key={invite.id}>
          <div className={styles.about}>
            <p className={styles.name}>
              {invite.name || "Ainda nas boas-vindas"}
            </p>
            <p className={styles.date}>{`Entrou em ${invite.used}`}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
