"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Fragment, useEffect, useState, type ReactNode } from "react";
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
export function Discoteca({
  discs,
  entre,
  aoTocar,
}: {
  discs: ShelfObject[];
  /** O que fica no caixote depois do disco n (fone, caixa de som). */
  entre?: (n: number, grupo: number, total: number) => ReactNode;
  /** Avisa quando um disco começa a girar ou para (luz e som da cena). */
  aoTocar?: (girando: boolean) => void;
}) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const playing = discs.find((disc) => disc.id === playingId) ?? null;
  const girando = playing !== null && !paused;

  useEffect(() => {
    aoTocar?.(girando);
  }, [aoTocar, girando]);

  const toggle = (id: string) => {
    setPaused(false);
    setPlayingId((current) => (current === id ? null : id));
  };

  return (
    <MotionConfig reducedMotion="user">
      <ol className={styles.crate} aria-label="Seus discos">
        {discs.map((disc, index) => {
          const objeto = entre?.(index, 0, discs.length);
          return (
            <Fragment key={disc.id}>
              <Disco
                disc={disc}
                priority={index < 3}
                playing={disc.id === playingId}
                paused={paused}
                onToggle={toggle}
              />
              {objeto ? (
                <li className={styles.objeto} aria-hidden="true">
                  {objeto}
                </li>
              ) : null}
            </Fragment>
          );
        })}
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
