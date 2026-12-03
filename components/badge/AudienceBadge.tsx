import { LockIcon } from "@phosphor-icons/react/ssr";
import styles from "./badge.module.css";

/** Na M1 todo momento é "Só eu"; as outras plateias chegam na M2. */
export function AudienceBadge() {
  return (
    <span className={`${styles.badge} ${styles.private}`}>
      <LockIcon size={14} weight="bold" aria-hidden="true" />
      Só eu
    </span>
  );
}
