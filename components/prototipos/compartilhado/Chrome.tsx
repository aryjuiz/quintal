"use client";

import { CaretLeft } from "@phosphor-icons/react";
import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import styles from "./chrome.module.css";

/** Barra de cima de cada cômodo: voltar, título e uma ação. */
export function RoomBar({
  title,
  titleClassName,
  action,
}: {
  title: string;
  titleClassName?: string;
  action: ReactNode;
}) {
  return (
    <header className={styles.bar}>
      <a className={styles.skip} href="#conteudo">
        Pular para o conteúdo
      </a>
      <Link
        className={styles.iconBtn}
        href="/prototipos/comodos"
        aria-label="Voltar aos cômodos"
      >
        <CaretLeft size={22} weight="bold" />
      </Link>
      <div className={styles.titleBlock}>
        <p className={styles.kicker}>Cômodos da Ana</p>
        <h1 className={`${styles.title} ${titleClassName ?? ""}`}>{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function IconButton({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <button type="button" className={styles.iconBtn} aria-label={label}>
      {children}
    </button>
  );
}

type Theme = "light" | "dark" | null;

const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
};
const readTheme = () =>
  (document.documentElement.dataset.theme as Theme) ?? null;

/** Rodapé do protótipo: créditos das imagens e o modo Café ou Vinho. */
export function RoomFoot({ credit }: { credit: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => null);
  const choose = (value: "light" | "dark") => {
    document.documentElement.dataset.theme = value;
  };
  return (
    <footer className={styles.foot}>
      <span>{credit}</span>
      <span className={styles.modes} role="group" aria-label="Modo">
        <button
          type="button"
          aria-pressed={theme === "light"}
          onClick={() => choose("light")}
        >
          Café
        </button>
        <button
          type="button"
          aria-pressed={theme === "dark"}
          onClick={() => choose("dark")}
        >
          Vinho
        </button>
      </span>
    </footer>
  );
}

export { styles as chromeStyles };
