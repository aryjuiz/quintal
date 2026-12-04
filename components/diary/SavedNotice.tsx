import { Notice } from "./Notice";
import styles from "./diary.module.css";

/** Depois de guardar: uma confirmação calma, sem festa. */
export function SavedNotice() {
  return (
    <Notice>
      <p className={styles.noticeText}>Momento guardado.</p>
    </Notice>
  );
}
