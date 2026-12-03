"use client";

import { Pause, Play } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { spring } from "../compartilhado/motion";
import type { Album } from "./data";
import { Vinil } from "./Disco";
import styles from "./discoteca.module.css";

/** Barra "Na vitrola": o disco que está girando, pausa e a ficha. */
export default function NaVitrola({
  album,
  paused,
  onPause,
  onOpen,
}: {
  album: Album;
  paused: boolean;
  onPause: () => void;
  onOpen: () => void;
}) {
  return (
    <motion.aside
      className={styles.nowPlaying}
      aria-label="Na vitrola"
      initial={{ y: 120, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 120, opacity: 0 }}
      transition={spring}
    >
      <Vinil album={album} spinning={!paused} className={styles.npDisc} />
      <span className={styles.npText} aria-live="polite">
        <span className={styles.npKicker}>
          {paused ? "Pausado" : "Na vitrola"}
        </span>
        <span className={styles.npTitle}>
          {album.title} · {album.artist}
        </span>
      </span>
      <button
        type="button"
        className={styles.npIcon}
        onClick={onPause}
        aria-label={paused ? "Voltar a girar" : "Pausar"}
      >
        {paused ? (
          <Play size={20} weight="fill" />
        ) : (
          <Pause size={20} weight="fill" />
        )}
      </button>
      <button type="button" className={styles.npBtn} onClick={onOpen}>
        Ficha
      </button>
    </motion.aside>
  );
}
