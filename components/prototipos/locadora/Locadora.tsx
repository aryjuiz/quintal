"use client";

import { Plus } from "@phosphor-icons/react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useState } from "react";
import { formatWhen, wikipediaPtFileUrl } from "lib/comodos";
import { IconButton, RoomBar, RoomFoot } from "../compartilhado/Chrome";
import Ficha, { type FichaFato } from "../compartilhado/Ficha";
import Foto from "../compartilhado/Foto";
import { springSoft } from "../compartilhado/motion";
import { films, type Film } from "./data";
import Fita from "./Fita";
import styles from "./locadora.module.css";

function FilmFicha({ film, onClose }: { film: Film; onClose: () => void }) {
  const facts: FichaFato[] = [
    { icon: "date", text: `Vi em ${formatWhen(film.watched)}` },
  ];
  if (film.place) facts.push({ icon: "place", text: film.place });
  return (
    <Ficha
      onClose={onClose}
      art={
        // A fita sai da caixa: sobe girando de leve até a ficha.
        <motion.span
          className={styles.fichaPoster}
          initial={{ y: 80, rotate: -10, opacity: 0 }}
          animate={{ y: 0, rotate: -2.5, opacity: 1 }}
          transition={{ ...springSoft, delay: 0.08 }}
        >
          <Foto
            src={wikipediaPtFileUrl(film.poster)}
            width={340}
            height={500}
            eager
          />
        </motion.span>
      }
      kicker={film.genre}
      title={film.title}
      subtitle={`${film.director} · ${film.year}`}
      rating={film.rating}
      note={film.note}
      facts={facts}
      audience={film.audience}
      credit={
        <>
          Pôster:{" "}
          <a
            href={`https://pt.wikipedia.org/wiki/Ficheiro:${film.poster.split("/")[2]}`}
            target="_blank"
            rel="noreferrer"
          >
            Wikipédia
          </a>
          , uso restrito a este protótipo.
        </>
      }
    />
  );
}

export default function Locadora() {
  const [flipped, setFlipped] = useState<string | null>(null);
  const [open, setOpen] = useState<Film | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.room}>
        <RoomBar
          title="Locadora"
          titleClassName={styles.neon}
          action={
            <IconButton label="Adicionar filmes">
              <Plus size={22} weight="bold" />
            </IconButton>
          }
        />
        <p className={styles.hint}>Toque numa fita para virar e ler o verso.</p>

        <main id="conteudo">
          <ol className={styles.wall} aria-label="Filmes que você viu">
            {films.map((film, index) => (
              <Fita
                key={film.id}
                film={film}
                eager={index < 4}
                flipped={flipped === film.id}
                onFlip={setFlipped}
                onOpen={setOpen}
              />
            ))}
          </ol>
          <p className={styles.end}>Você chegou ao fim do corredor.</p>
        </main>

        <RoomFoot
          credit={
            <>
              Pôsteres:{" "}
              <a
                href="https://pt.wikipedia.org"
                target="_blank"
                rel="noreferrer"
              >
                Wikipédia
              </a>
              , uso restrito a este protótipo.
            </>
          }
        />

        <AnimatePresence>
          {open ? (
            <FilmFicha
              key={open.id}
              film={open}
              onClose={() => setOpen(null)}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
