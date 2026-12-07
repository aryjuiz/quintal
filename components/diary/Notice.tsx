"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./diary.module.css";

/**
 * Aviso que chega já na página (depois de guardar ou excluir). Regiões
 * `role="status"` só anunciam o que muda, então o foco vai até ele, na hora
 * em que a página monta (síncrono, como pede o modo estrito).
 */
export function Notice({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} className={styles.notice} role="status" tabIndex={-1}>
      {children}
    </div>
  );
}
