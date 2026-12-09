"use client";

import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useRef } from "react";
import { Capa } from "../Capa";
import { CapaTipografica } from "../CapaTipografica";
import { formatRating, starsText } from "../formato";
import { spring, springSoft } from "../motion";
import { byLine, type ShelfObject } from "../tipos";
import styles from "./locadora.module.css";

/**
 * Uma fita de pé na tábua. Tocar vira a caixa; no verso, a nota, o dia e o
 * começo do que a pessoa escreveu. A face de costas fica inerte, para o
 * teclado e o leitor de tela só encontrarem o lado visível.
 */
export function Fita({
  film,
  priority,
  flipped,
  onFlip,
  onOpen,
}: {
  film: ShelfObject;
  priority: boolean;
  flipped: boolean;
  onFlip: (id: string | null) => void;
  onOpen: (film: ShelfObject) => void;
}) {
  const front = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);

  const flip = () => {
    onFlip(film.id);
    requestAnimationFrame(() => more.current?.focus());
  };
  const unflip = () => {
    onFlip(null);
    requestAnimationFrame(() => front.current?.focus());
  };

  return (
    <li className={styles.slot}>
      <motion.div
        className={styles.lift}
        whileHover={{ y: -5 }}
        whileTap={{ scale: 0.98 }}
        transition={spring}
      >
        <motion.div
          className={styles.tape}
          initial={false}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={springSoft}
        >
          <motion.button
            ref={front}
            type="button"
            layoutId={`poster-${film.id}`}
            className={styles.front}
            onClick={flip}
            inert={flipped}
            aria-label={`${film.title}. Virar a fita`}
          >
            {film.coverUrl ? (
              <Capa
                className={styles.poster}
                src={film.coverUrl}
                alt={`Pôster de ${film.title}`}
                width={300}
                height={450}
                sizes="(max-width: 759px) 30vw, 140px"
                priority={priority}
              />
            ) : (
              <CapaTipografica title={film.title} by={byLine(film) || null} />
            )}
            <span className={styles.sheen} aria-hidden="true" />
          </motion.button>

          <div
            className={styles.back}
            inert={!flipped}
            role="group"
            aria-label={`Verso de ${film.title}`}
            onKeyDown={(event) => event.key === "Escape" && unflip()}
          >
            <span className={styles.backHead}>
              {film.rating ? (
                <span
                  className={styles.backStars}
                  role="img"
                  aria-label={`Nota: ${formatRating(film.rating)}`}
                >
                  {starsText(film.rating)}
                </span>
              ) : (
                <span />
              )}
              <button
                type="button"
                className={styles.unflip}
                onClick={unflip}
                aria-label="Virar de volta"
              >
                <ArrowCounterClockwiseIcon size={18} aria-hidden="true" />
              </button>
            </span>
            {film.addedLabel ? (
              <span className={styles.backDate}>Desde {film.addedLabel}</span>
            ) : null}
            {film.note ? (
              <span className={styles.backNote}>{film.note}</span>
            ) : (
              <span className={styles.backNote} />
            )}
            <button
              ref={more}
              type="button"
              className={styles.more}
              onClick={() => onOpen(film)}
            >
              Ver ficha
            </button>
          </div>
        </motion.div>
      </motion.div>
      <p className={styles.caption} aria-hidden="true">
        <span className={styles.captionTitle}>{film.title}</span>
        <span className={styles.captionBy}>{byLine(film)}</span>
      </p>
    </li>
  );
}
