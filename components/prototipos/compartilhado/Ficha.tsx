"use client";

import { CalendarBlank, MapPin, MusicNotes, X } from "@phosphor-icons/react";
import { motion, type PanInfo } from "motion/react";
import { useRef, type ReactNode } from "react";
import { formatRating, starsText } from "lib/comodos";
import Audience, { type Plateia } from "./Audience";
import { spring } from "./motion";
import { useDialog } from "./useDialog";
import styles from "./ficha.module.css";

export type FichaFato = {
  icon: "date" | "place" | "song";
  text: string;
};

const FACT_ICON = {
  date: CalendarBlank,
  place: MapPin,
  song: MusicNotes,
} as const;

/**
 * A ficha que sobe de baixo (o padrão da Biblioteca): arrastar para baixo,
 * tocar fora ou Escape fecham. A arte vem de quem chama, com o mesmo
 * layoutId do item da estante, para a transição compartilhada.
 */
export default function Ficha({
  onClose,
  art,
  kicker,
  title,
  subtitle,
  rating,
  note,
  facts,
  audience,
  credit,
}: {
  onClose: () => void;
  art: ReactNode;
  kicker: string;
  title: string;
  subtitle: string;
  rating?: number | null;
  note?: string | null;
  facts: FichaFato[];
  audience: Plateia;
  credit?: ReactNode;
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
          <X size={20} weight="bold" />
        </button>
        <div className={styles.head}>
          {art}
          <div>
            <p className={styles.kicker}>{kicker}</p>
            <h2 id="ficha-titulo" className={styles.title}>
              {title}
            </h2>
            <p className={styles.subtitle}>{subtitle}</p>
            {rating ? (
              <span
                className={styles.stars}
                role="img"
                aria-label={`Nota: ${formatRating(rating)}`}
              >
                {starsText(rating)}
              </span>
            ) : null}
          </div>
        </div>
        {note ? <blockquote className={styles.note}>{note}</blockquote> : null}
        <ul className={styles.facts}>
          {facts.map((fact) => {
            const Icon = FACT_ICON[fact.icon];
            return (
              <li key={fact.icon + fact.text}>
                <Icon size={18} aria-hidden="true" />
                {fact.text}
              </li>
            );
          })}
        </ul>
        <div className={styles.foot}>
          <Audience who={audience} />
          <a className={styles.link} href="#">
            Abrir no diário
          </a>
        </div>
        {credit ? <p className={styles.credit}>{credit}</p> : null}
      </motion.section>
    </>
  );
}
