"use client";

import { motion } from "motion/react";
import { itunesArtworkUrl } from "lib/comodos";
import Foto from "../compartilhado/Foto";
import { spring, springSoft } from "../compartilhado/motion";
import type { Album } from "./data";
import styles from "./discoteca.module.css";

/** O vinil: sulcos que giram e, no selo, a própria capa. */
export function Vinil({
  album,
  spinning,
  className,
}: {
  album: Album;
  spinning: boolean;
  className?: string;
}) {
  return (
    <span
      className={`${styles.vinyl} ${className ?? ""}`}
      style={{ "--label": album.label } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className={`${styles.grooves} ${spinning ? styles.spinning : ""}`}>
        <Foto
          className={styles.label}
          src={itunesArtworkUrl(album.artwork, 200)}
          width={200}
          height={200}
        />
      </span>
      <span className={styles.shine} />
    </span>
  );
}

/** Capa de disco na prateleira: tocar tira o vinil da capa e ele gira. */
export default function Disco({
  album,
  eager,
  playing,
  paused,
  onToggle,
}: {
  album: Album;
  eager: boolean;
  playing: boolean;
  paused: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <li className={styles.slot}>
      <motion.button
        type="button"
        className={styles.record}
        aria-pressed={playing}
        aria-label={`${album.title}, ${album.artist}. Pôr na vitrola`}
        onClick={() => onToggle(album.id)}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.97 }}
        transition={spring}
      >
        <motion.span
          className={styles.vinylSlot}
          initial={false}
          animate={playing ? { x: "18%", y: "-46%" } : { x: "12%", y: "0%" }}
          transition={springSoft}
        >
          <Vinil album={album} spinning={playing && !paused} />
        </motion.span>
        <motion.span
          layoutId={`capa-${album.id}`}
          className={styles.sleeve}
          initial={false}
          animate={playing ? { y: 10, rotate: -3 } : { y: 0, rotate: 0 }}
          transition={springSoft}
        >
          <Foto
            src={itunesArtworkUrl(album.artwork, 600)}
            width={600}
            height={600}
            eager={eager}
          />
        </motion.span>
      </motion.button>
      <p className={styles.caption}>
        <span className={styles.recordTitle}>{album.title}</span>
        <span className={styles.recordArtist}>
          {album.artist} · {album.year}
        </span>
      </p>
    </li>
  );
}
