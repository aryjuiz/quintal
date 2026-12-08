"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useState } from "react";
import { Capa } from "../Capa";
import { Ficha } from "../Ficha";
import { spring } from "../motion";
import type { ShelfObject } from "../tipos";
import { Disco } from "./Disco";
import { NaVitrola } from "./NaVitrola";
import styles from "./discoteca.module.css";

/**
 * A Discoteca: os discos num caixote, o mais novo primeiro. Tocar num disco
 * tira o vinil da capa e ele gira; a barra "Na vitrola" pausa e abre a
 * ficha, para onde a capa viaja. Tocar de novo devolve o disco.
 */
export function Discoteca({ discs }: { discs: ShelfObject[] }) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const playing = discs.find((disc) => disc.id === playingId) ?? null;

  const toggle = (id: string) => {
    setPaused(false);
    setPlayingId((current) => (current === id ? null : id));
  };

  return (
    <MotionConfig reducedMotion="user">
      <ol className={styles.crate} aria-label="Seus discos">
        {discs.map((disc, index) => (
          <Disco
            key={disc.id}
            disc={disc}
            priority={index < 3}
            playing={disc.id === playingId}
            paused={paused}
            onToggle={toggle}
          />
        ))}
      </ol>

      <AnimatePresence>
        {playing ? (
          <NaVitrola
            key="vitrola"
            disc={playing}
            paused={paused}
            onPause={() => setPaused((value) => !value)}
            onOpen={() => setOpen(true)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {playing && open ? (
          <Ficha
            key={playing.id}
            item={playing}
            onClose={() => setOpen(false)}
            art={
              <motion.span
                layoutId={`capa-${playing.id}`}
                className={styles.fichaCover}
                transition={spring}
              >
                <Capa
                  src={playing.coverUrl}
                  alt={`Capa de ${playing.title}`}
                  width={400}
                  height={400}
                  sizes="132px"
                />
              </motion.span>
            }
          />
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}
