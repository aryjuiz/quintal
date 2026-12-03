import Link from "next/link";
import { AudienceBadge } from "components/badge/AudienceBadge";
import mode from "components/brand/mode.module.css";
import styles from "./diary.module.css";

/** O convite para escrever muda de tom com o modo. */
export function Invitation() {
  return (
    <Link className={styles.invitation} href="/diario/novo">
      <svg className={styles.ring} viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r="46"
          strokeWidth="5"
          strokeDasharray="190 14 60 9 18 7"
        />
        <circle
          cx="60"
          cy="60"
          r="41"
          strokeWidth="1.5"
          strokeDasharray="40 30 70 20"
          opacity="0.6"
        />
      </svg>
      <span className={styles.kicker}>
        <span className={mode.cafe}>Puxa uma cadeira.</span>
        <span className={mode.vinho}>Serve uma taça.</span>
      </span>
      <span className={styles.prompt}>
        <span className={mode.cafe}>O que ficou de hoje?</span>
        <span className={mode.vinho}>Conta aí: como foi o dia?</span>
      </span>
      <span className={styles.invitationRow}>
        <AudienceBadge />
      </span>
    </Link>
  );
}
