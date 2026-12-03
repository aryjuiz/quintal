"use client";

import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useRef } from "react";
import {
  formatRating,
  formatWhen,
  starsText,
  wikipediaPtFileUrl,
} from "lib/comodos";
import Foto from "../compartilhado/Foto";
import { spring, springSoft } from "../compartilhado/motion";
import type { Film } from "./data";
import styles from "./locadora.module.css";

/**
 * Uma fita na prateleira. Tocar vira a caixa (3D); no verso, a nota, o dia
 * e o começo do que a pessoa escreveu. Cada face é inerte quando está de
 * costas, para o teclado e o leitor de tela só encontrarem o lado visível.
 */
export default function Fita({
  film,
  eager,
  flipped,
  onFlip,
  onOpen,
}: {
  film: Film;
  eager: boolean;
  flipped: boolean;
  onFlip: (id: string | null) => void;
  onOpen: (film: Film) => void;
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
        whileHover={{ y: -6 }}
        whileTap={{ scale: 0.97 }}
        transition={spring}
      >
        <motion.div
          className={styles.tape}
          initial={false}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={springSoft}
        >
          <button
            ref={front}
            type="button"
            className={styles.front}
            onClick={flip}
            inert={flipped}
            aria-label={`${film.title}, ${film.year}. Virar a fita`}
          >
            <Foto
              className={styles.poster}
              src={wikipediaPtFileUrl(film.poster)}
              width={340}
              height={500}
              eager={eager}
            />
            <span className={styles.band} aria-hidden="true">
              Quintal Vídeo
            </span>
            <span
              className={styles.genre}
              style={{ background: film.tag }}
              aria-hidden="true"
            >
              {film.genre}
            </span>
            {film.rewound ? (
              <span className={styles.sticker} aria-hidden="true">
                Seja gentil, rebobine
              </span>
            ) : null}
            <span className={styles.sheen} aria-hidden="true" />
          </button>

          <div
            className={styles.back}
            inert={!flipped}
            role="group"
            aria-label={`Verso de ${film.title}`}
            onKeyDown={(event) => event.key === "Escape" && unflip()}
          >
            <span className={styles.backHead}>
              <span
                className={styles.backStars}
                role="img"
                aria-label={`Nota: ${formatRating(film.rating)}`}
              >
                {starsText(film.rating)}
              </span>
              <button
                type="button"
                className={styles.unflip}
                onClick={unflip}
                aria-label="Virar de volta"
              >
                <ArrowCounterClockwise size={18} weight="bold" />
              </button>
            </span>
            <span className={styles.backDate}>
              Vi em {formatWhen(film.watched)}
            </span>
            <span className={styles.backNote}>“{film.note}”</span>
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
    </li>
  );
}
