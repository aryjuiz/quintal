"use client";

import { motion, type Variants } from "motion/react";
import { Capa } from "../Capa";
import { spring, springSoft } from "../motion";
import type { ShelfObject } from "../tipos";
import styles from "./discoteca.module.css";

/** O vinil: sulcos que giram por baixo de um reflexo parado e a capa no selo. */
export function Vinil({
  disc,
  spinning,
  className,
}: {
  disc: ShelfObject;
  spinning: boolean;
  className?: string;
}) {
  return (
    <span className={`${styles.vinyl} ${className ?? ""}`} aria-hidden="true">
      <span className={`${styles.grooves} ${spinning ? styles.spinning : ""}`}>
        <Capa
          className={styles.label}
          src={disc.coverUrl}
          alt=""
          width={96}
          height={96}
          sizes="64px"
        />
      </span>
      <span className={styles.shine} />
    </span>
  );
}

// O vinil espia pela borda da capa; ao passar o mouse sai um pouco mais; na
// vitrola, sobe inteiro para fora e a capa se inclina.
const vinylMoves: Variants = {
  rest: { x: "13%", y: "0%" },
  peek: { x: "26%", y: "0%" },
  playing: { x: "16%", y: "-34%" },
};
const sleeveMoves: Variants = {
  rest: { y: 0, rotate: 0 },
  peek: { y: -3, rotate: 0 },
  playing: { y: 8, rotate: -2.5 },
};

/** Um disco no caixote: tocar tira o vinil da capa e põe na vitrola. */
export function Disco({
  disc,
  priority,
  playing,
  paused,
  onToggle,
}: {
  disc: ShelfObject;
  priority: boolean;
  playing: boolean;
  paused: boolean;
  onToggle: (id: string) => void;
}) {
  const state = playing ? "playing" : "rest";
  return (
    <li className={styles.slot} data-playing={playing || undefined}>
      <motion.button
        type="button"
        className={styles.record}
        aria-pressed={playing}
        aria-label={`${disc.title}, ${disc.by}. Pôr na vitrola`}
        onClick={() => onToggle(disc.id)}
        initial={false}
        animate={state}
        whileHover={playing ? undefined : "peek"}
        whileFocus={playing ? undefined : "peek"}
        whileTap={{ scale: 0.98 }}
        transition={spring}
      >
        <motion.span
          className={styles.vinylSlot}
          variants={vinylMoves}
          transition={springSoft}
        >
          <Vinil disc={disc} spinning={playing && !paused} />
        </motion.span>
        <motion.span
          layoutId={`capa-${disc.id}`}
          className={styles.sleeve}
          variants={sleeveMoves}
          transition={springSoft}
        >
          <Capa
            src={disc.coverUrl}
            alt={`Capa de ${disc.title}`}
            width={400}
            height={400}
            sizes="(max-width: 759px) 45vw, 190px"
            priority={priority}
          />
        </motion.span>
      </motion.button>
      <p className={styles.caption}>
        <span className={styles.recordTitle}>{disc.title}</span>
        <span className={styles.recordBy}>{disc.by}</span>
      </p>
    </li>
  );
}
