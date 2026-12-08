"use client";

import { useId } from "react";
import { Stars } from "components/entry/WorkAttachment";
import {
  statusLabel,
  TASTE_STATUSES,
  type TasteKind,
  type TasteStatus,
} from "lib/taste";
import type { TasteCopy } from "./taste-copy";
import composer from "./composer.module.css";
import styles from "./taste.module.css";

const ratingText = (rating: number | null) =>
  rating === null
    ? "Sem nota"
    : `${rating.toLocaleString("pt-BR")} ${rating === 1 ? "estrela" : "estrelas"}`;

/**
 * O status (quero ler, lendo, li, reli) e a nota, de ½ a 5 estrelas. A nota
 * é um controle deslizante (setas mudam de meia em meia; 0 é sem nota) com as
 * estrelas desenhadas ao lado. "Quero" não tem nota.
 */
export function TasteFields({
  kind,
  copy,
  status,
  rating,
  onChange,
}: {
  kind: TasteKind;
  copy: TasteCopy;
  status: TasteStatus;
  rating: number | null;
  onChange: (next: { status: TasteStatus; rating: number | null }) => void;
}) {
  const name = useId();
  const ratingId = useId();
  const wanted = status === "want";

  return (
    <>
      <fieldset className={composer.precisions}>
        <legend className={composer.legend}>Status</legend>
        {TASTE_STATUSES[kind].map((option) => (
          <label key={option} className={composer.option}>
            <input
              type="radio"
              name={name}
              checked={status === option}
              onChange={() => onChange({ status: option, rating })}
            />
            {statusLabel(kind, option)}
          </label>
        ))}
      </fieldset>
      {wanted ? (
        <p className={styles.ratingLater}>{copy.ratingAfter}</p>
      ) : (
        <div className={styles.rating}>
          <label className={styles.label} htmlFor={ratingId}>
            Nota
          </label>
          <span className={styles.ratingRow}>
            <input
              id={ratingId}
              className={styles.range}
              type="range"
              min={0}
              max={5}
              step={0.5}
              value={rating ?? 0}
              aria-valuetext={ratingText(rating)}
              onChange={(event) => {
                const value = Number(event.target.value);
                onChange({ status, rating: value === 0 ? null : value });
              }}
            />
            <Stars rating={rating ?? 0} decorative />
            <span className={styles.ratingValue} aria-hidden="true">
              {ratingText(rating)}
            </span>
          </span>
        </div>
      )}
    </>
  );
}
