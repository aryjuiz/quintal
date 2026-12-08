"use client";

import { AnimatePresence, MotionConfig } from "motion/react";
import { useState } from "react";
import { Cabecalho } from "components/comodos/Cabecalho";
import { ropeDrop } from "components/comodos/formato";
import { RoomFoot } from "../compartilhado/Chrome";
import Ampliada from "./Ampliada";
import { photos, type Photo } from "./data";
import Polaroid from "./Polaroid";
import styles from "./varal.module.css";

const SAG = 26;

/** Uma corda: a curva é desenhada em SVG e as fotos descem junto com ela. */
function Corda({
  items,
  label,
  eager,
  onOpen,
}: {
  items: Photo[];
  label: string;
  eager: boolean;
  onOpen: (photo: Photo) => void;
}) {
  return (
    <div className={styles.scroller}>
      <div className={styles.line}>
        <svg
          className={styles.rope}
          viewBox="0 0 100 20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* y(t) = 2 + 40 t (1 − t): a mesma parábola de ropeDrop. */}
          <path d="M0,2 Q50,22 100,2" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul className={styles.items} aria-label={label}>
          {items.map((photo, index) => (
            <Polaroid
              key={photo.id}
              photo={photo}
              drop={ropeDrop(index, items.length, SAG)}
              eager={eager}
              onOpen={onOpen}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Varal() {
  const [open, setOpen] = useState<Photo | null>(null);
  const half = Math.ceil(photos.length / 2);

  return (
    <MotionConfig reducedMotion="user">
      <main>
        <Cabecalho
          title="Varal"
          phrase="As fotos dos seus registros. Ninguém é marcado, e elas saem sem GPS."
        />
        <div className={styles.lines}>
          <Corda
            items={photos.slice(0, half)}
            label="Fotos deste ano"
            eager
            onOpen={setOpen}
          />
          <Corda
            items={photos.slice(half)}
            label="Fotos de antes"
            eager={false}
            onOpen={setOpen}
          />
        </div>

        <RoomFoot
          end="Todas as fotos estão no varal."
          credit={
            <>
              Fotos:{" "}
              <a
                href="https://commons.wikimedia.org"
                target="_blank"
                rel="noreferrer"
              >
                Wikimedia Commons
              </a>
              , com autor e licença em cada uma.
            </>
          }
        />

        <AnimatePresence>
          {open ? (
            <Ampliada
              key={open.id}
              photo={open}
              onClose={() => setOpen(null)}
            />
          ) : null}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
