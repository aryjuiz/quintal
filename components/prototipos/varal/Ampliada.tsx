"use client";

import { CalendarBlank, MapPin, X } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useRef } from "react";
import { formatWhen } from "components/comodos/formato";
import Audience from "../compartilhado/Audience";
import { spring } from "components/comodos/motion";
import { useDialog } from "components/comodos/useDialog";
import type { Photo } from "./data";
import { PolaroidFace } from "./Polaroid";
import styles from "./varal.module.css";

/** A foto tirada do varal: grande, reta, com lugar, data e o que foi escrito. */
export default function Ampliada({
  photo,
  onClose,
}: {
  photo: Photo;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const commons = `https://commons.wikimedia.org/wiki/File:${photo.file.split("/")[2]}`;

  return (
    <>
      <motion.div
        className={styles.scrim}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <div
        ref={ref}
        className={styles.lightbox}
        role="dialog"
        aria-modal="true"
        aria-labelledby="foto-legenda"
        onClick={(event) => event.target === event.currentTarget && onClose()}
      >
        <motion.figure
          layoutId={`polaroid-${photo.id}`}
          className={`${styles.polaroid} ${styles.big}`}
          transition={spring}
        >
          <PolaroidFace photo={photo} width={960} />
        </motion.figure>
        <motion.section
          className={styles.card}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ ...spring, delay: 0.06 }}
        >
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="Pendurar de volta"
            data-autofocus
          >
            <X size={20} weight="bold" />
          </button>
          <h2 id="foto-legenda" className={styles.cardTitle}>
            {photo.caption}
          </h2>
          <ul className={styles.facts}>
            <li>
              <MapPin size={18} aria-hidden="true" />
              {photo.place}
            </li>
            <li>
              <CalendarBlank size={18} aria-hidden="true" />
              {formatWhen(photo.taken)}
            </li>
          </ul>
          <p className={styles.text}>{photo.text}</p>
          <div className={styles.cardFoot}>
            <Audience who={photo.audience} />
            <a className={styles.link} href="#">
              Abrir no diário
            </a>
          </div>
          <p className={styles.credit}>
            Foto: {photo.credit.author}, {photo.credit.license},{" "}
            <a href={commons} target="_blank" rel="noreferrer">
              Wikimedia Commons
            </a>
            .
          </p>
        </motion.section>
      </div>
    </>
  );
}
