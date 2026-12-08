"use client";

import { motion } from "motion/react";
import { commonsThumbUrl, shortWhen } from "components/comodos/formato";
import Foto from "../compartilhado/Foto";
import { springSoft } from "components/comodos/motion";
import type { Photo } from "./data";
import styles from "./varal.module.css";

/** A foto em si: moldura branca e legenda escrita à mão. */
export function PolaroidFace({
  photo,
  width,
  eager = width > 500,
}: {
  photo: Photo;
  width: number;
  eager?: boolean;
}) {
  return (
    <>
      <Foto
        className={styles.photo}
        src={commonsThumbUrl(photo.file, width)}
        width={width}
        height={width}
        eager={eager}
      />
      <span className={styles.caption}>
        {photo.caption}
        <span className={styles.captionDate}>{shortWhen(photo.taken)}</span>
      </span>
    </>
  );
}

/**
 * Uma polaroid presa no varal. A altura acompanha a barriga da corda
 * (`drop`), e ela balança devagar a partir do pregador.
 */
export default function Polaroid({
  photo,
  drop,
  eager,
  onOpen,
}: {
  photo: Photo;
  drop: number;
  eager: boolean;
  onOpen: (photo: Photo) => void;
}) {
  return (
    <li
      className={styles.item}
      style={
        {
          "--tilt": `${photo.tilt}deg`,
          "--drop": `${drop}px`,
        } as React.CSSProperties
      }
    >
      <span className={styles.hang}>
        <span className={styles.peg} aria-hidden="true" />
        <motion.button
          type="button"
          layoutId={`polaroid-${photo.id}`}
          className={styles.polaroid}
          aria-label={`${photo.caption}, ${shortWhen(photo.taken)}. Ampliar`}
          onClick={() => onOpen(photo)}
          whileHover={{ rotate: 1.5, y: 3 }}
          whileTap={{ scale: 0.96, rotate: -2 }}
          transition={springSoft}
        >
          <PolaroidFace photo={photo} width={330} eager={eager} />
        </motion.button>
      </span>
    </li>
  );
}
