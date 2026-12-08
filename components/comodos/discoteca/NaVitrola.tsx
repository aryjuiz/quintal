"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { spring } from "../motion";
import type { ShelfObject } from "../tipos";
import { Vinil } from "./Disco";
import styles from "./discoteca.module.css";

/** A barra "Na vitrola": o disco que gira, pausar e a ficha. */
export function NaVitrola({
  disc,
  paused,
  onPause,
  onOpen,
}: {
  disc: ShelfObject;
  paused: boolean;
  onPause: () => void;
  onOpen: () => void;
}) {
  return (
    <motion.aside
      className={styles.nowPlaying}
      aria-label="Na vitrola"
      initial={{ y: 96, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 96, opacity: 0 }}
      transition={spring}
    >
      <Vinil disc={disc} spinning={!paused} className={styles.npDisc} />
      <span className={styles.npText} aria-live="polite">
        <span className={styles.npState}>
          {paused ? "Pausado" : "Na vitrola"}
        </span>
        <span className={styles.npTitle}>{disc.title}</span>
        <span className={styles.npBy}>{disc.by}</span>
      </span>
      <button
        type="button"
        className={styles.npIcon}
        onClick={onPause}
        aria-label={paused ? "Voltar a girar" : "Pausar"}
      >
        {paused ? (
          <PlayIcon size={20} weight="fill" aria-hidden="true" />
        ) : (
          <PauseIcon size={20} weight="fill" aria-hidden="true" />
        )}
      </button>
      <button type="button" className={styles.npMore} onClick={onOpen}>
        Ver ficha
      </button>
    </motion.aside>
  );
}
