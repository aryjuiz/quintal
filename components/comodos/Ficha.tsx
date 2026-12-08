"use client";

import { CalendarBlankIcon, NotebookIcon, XIcon } from "@phosphor-icons/react";
import { motion, type PanInfo } from "motion/react";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { formatRating, starsText } from "./formato";
import { spring } from "./motion";
import { byLine, type ShelfObject } from "./tipos";
import { useDialog } from "./useDialog";
import styles from "./ficha.module.css";

/**
 * A ficha que sobe de baixo: arrastar para baixo, tocar fora ou Escape
 * fecham, e o foco volta para o objeto. A arte vem de quem chama, com o
 * mesmo layoutId do objeto na estante, para a capa viajar até aqui.
 */
export function Ficha({
  item,
  art,
  onClose,
  children,
}: {
  item: ShelfObject;
  art: ReactNode;
  onClose: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useDialog(ref, onClose);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  return (
    <>
      <motion.div
        className={styles.scrim}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.section
        ref={ref}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ficha-titulo"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={spring}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={onDragEnd}
      >
        <span className={styles.handle} aria-hidden="true" />
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fechar a ficha"
          data-autofocus
        >
          <XIcon size={20} />
        </button>
        <div className={styles.head}>
          {art}
          <div>
            <h2 id="ficha-titulo" className={styles.title}>
              {item.title}
            </h2>
            <p className={styles.subtitle}>{byLine(item)}</p>
            <span className={styles.statusLine}>
              {item.status ? (
                <span className={styles.status}>{item.status}</span>
              ) : null}
              {item.rating ? (
                <span
                  className={styles.stars}
                  role="img"
                  aria-label={`Nota: ${formatRating(item.rating)}`}
                >
                  {starsText(item.rating)}
                </span>
              ) : null}
            </span>
          </div>
        </div>
        {item.note ? <p className={styles.note}>{item.note}</p> : null}
        {children}
        {item.addedLabel || item.dayHref ? (
          <div className={styles.foot}>
            {item.addedLabel ? (
              <span className={styles.fact}>
                <CalendarBlankIcon size={17} aria-hidden="true" />
                Na estante desde {item.addedLabel}
              </span>
            ) : (
              <span />
            )}
            {item.dayHref ? (
              <Link className={styles.link} href={item.dayHref}>
                <NotebookIcon size={17} aria-hidden="true" />
                Ver no diário
              </Link>
            ) : null}
          </div>
        ) : null}
        {item.credit ? <p className={styles.credit}>{item.credit}</p> : null}
      </motion.section>
    </>
  );
}
