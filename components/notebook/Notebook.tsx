import type { ReactNode } from "react";
import styles from "./notebook.module.css";

export function Notebook({ children }: { children: ReactNode }) {
  return <div className={styles.notebook}>{children}</div>;
}
