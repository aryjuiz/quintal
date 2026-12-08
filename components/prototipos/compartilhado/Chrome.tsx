import type { ReactNode } from "react";
import styles from "./chrome.module.css";

/** O fim da lista e, embaixo, de onde vêm as imagens do protótipo. */
export function RoomFoot({ end, credit }: { end: string; credit: ReactNode }) {
  return (
    <footer className={styles.foot}>
      <p className={styles.end}>{end}</p>
      <p className={styles.credit}>{credit}</p>
    </footer>
  );
}
