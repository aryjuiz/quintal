"use client";

import Link from "next/link";
import styles from "./composer.module.css";

/** Voltar sem guardar; se há texto novo ou mudado, pergunta antes de descartar. */
export function CancelLink({ initialBody = "" }: { initialBody?: string }) {
  return (
    <Link
      className={styles.cancel}
      href="/diario"
      onClick={(event) => {
        const field = document.getElementById("corpo");
        if (!(field instanceof HTMLTextAreaElement)) return;
        const changed = field.value.trim() !== initialBody.trim();
        if (changed && !window.confirm("Descartar o que você escreveu?")) {
          event.preventDefault();
        }
      }}
    >
      Cancelar
    </Link>
  );
}
