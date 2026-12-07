import { Notice } from "./Notice";
import styles from "./diary.module.css";

/** Depois de guardar: uma frase calma perto do campo, sem cartão nem festa. */
export function SavedNotice() {
  return (
    <Notice>
      <p className={styles.noticeText}>Guardado.</p>
    </Notice>
  );
}
