"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Fragment, useState, type ReactNode } from "react";
import { agrupar } from "../agrupar";
import { Capa } from "../Capa";
import { CapaTipografica } from "../CapaTipografica";
import { Ficha } from "../Ficha";
import { spring } from "../motion";
import { byLine, type ShelfObject } from "../tipos";
import { Fita } from "./Fita";
import styles from "./locadora.module.css";

/**
 * A Locadora: os filmes em corredores, fitas de pé numa tábua. Tocar vira a
 * fita; do verso, a ficha abre e o pôster viaja até ela.
 */
export function Locadora({
  films,
  entre,
}: {
  films: ShelfObject[];
  /** O que fica de pé depois da fita n do corredor (pipoca, plaquinha). */
  entre?: (n: number, corredor: number, total: number) => ReactNode;
}) {
  const [flipped, setFlipped] = useState<string | null>(null);
  const [open, setOpen] = useState<ShelfObject | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      {agrupar(films).map(([aisle, list], index) => {
        const heading = `corredor-${index}`;
        return (
          <section
            key={aisle ?? "filmes"}
            className={styles.aisle}
            aria-labelledby={aisle ? heading : undefined}
            aria-label={aisle ? undefined : "Seus filmes"}
          >
            {aisle ? (
              <h2 id={heading} className={styles.aisleName}>
                {aisle}
              </h2>
            ) : null}
            <ol className={styles.wall}>
              {list.map((film, n) => {
                const objeto = entre?.(n, index, list.length);
                return (
                  <Fragment key={film.id}>
                    <Fita
                      film={film}
                      priority={index === 0 && n < 4}
                      flipped={flipped === film.id}
                      onFlip={setFlipped}
                      onOpen={(chosen) => {
                        setFlipped(null);
                        setOpen(chosen);
                      }}
                    />
                    {objeto ? (
                      <li className={styles.objeto} aria-hidden="true">
                        <span className={styles.objetoPe}>{objeto}</span>
                      </li>
                    ) : null}
                  </Fragment>
                );
              })}
            </ol>
          </section>
        );
      })}

      <AnimatePresence>
        {open ? (
          <Ficha
            key={open.id}
            item={open}
            onClose={() => setOpen(null)}
            art={
              <motion.span
                layoutId={`poster-${open.id}`}
                className={styles.fichaPoster}
                transition={spring}
              >
                {open.coverUrl ? (
                  <Capa
                    src={open.coverUrl}
                    alt={`Pôster de ${open.title}`}
                    width={300}
                    height={450}
                    sizes="104px"
                  />
                ) : (
                  <CapaTipografica
                    title={open.title}
                    by={byLine(open) || null}
                  />
                )}
              </motion.span>
            }
          />
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}
