"use client";

import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { spring } from "components/comodos/motion";
import { COMODOS, type Comodo } from "lib/comodo";
import Audience, { type Plateia } from "../compartilhado/Audience";
import { RoomFoot } from "../compartilhado/Chrome";
import Foto from "../compartilhado/Foto";
import {
  anoEmCapas,
  ArteBiblioteca,
  ArteDiscoteca,
  ArteLocadora,
  ArteVaral,
} from "./Portas";
import styles from "./comodos.module.css";

type Porta = {
  comodo: Comodo;
  href: string;
  meta: string;
  audience: Plateia;
  art: ReactNode;
};

const portas: Porta[] = [
  {
    comodo: "livro",
    href: "/prototipos/biblioteca",
    meta: "Torto Arado entrou ontem.",
    audience: "Meu círculo",
    art: <ArteBiblioteca />,
  },
  {
    comodo: "filme",
    href: "/prototipos/locadora",
    meta: "Central do Brasil, revisto depois de dez anos.",
    audience: "Meu círculo",
    art: <ArteLocadora />,
  },
  {
    comodo: "disco",
    href: "/prototipos/discoteca",
    meta: "Clube da Esquina ficou na vitrola.",
    audience: "Só eu",
    art: <ArteDiscoteca />,
  },
  {
    comodo: "foto",
    href: "/prototipos/varal",
    meta: "Pampulha, fim de tarde.",
    audience: "Só eu",
    art: <ArteVaral />,
  },
];

const MotionLink = motion.create(Link);

/**
 * A entrada dos Cômodos: as quatro portas uma embaixo da outra, cada uma com
 * o trecho de margem na cor do cômodo e o próprio conteúdo como imagem; e o
 * seu ano em capas, que só você vê.
 */
export default function Comodos() {
  return (
    <MotionConfig reducedMotion="user">
      <main>
        <header className={styles.top}>
          <h1 className={styles.title}>Cômodos</h1>
          <p className={styles.phrase}>
            O que você leu, viu, ouviu e fotografou, cada coisa no seu lugar.
          </p>
        </header>

        <nav aria-label="Cômodos">
          <ul className={styles.doors}>
            {portas.map((porta) => {
              const info = COMODOS[porta.comodo];
              return (
                <li
                  key={porta.href}
                  style={{ "--cor": info.color } as CSSProperties}
                >
                  <MotionLink
                    href={porta.href}
                    className={styles.door}
                    initial="rest"
                    whileHover="open"
                    whileFocus="open"
                  >
                    <motion.span
                      className={styles.art}
                      variants={{ rest: { x: 0 }, open: { x: 6 } }}
                      transition={spring}
                    >
                      {porta.art}
                    </motion.span>
                    <span className={styles.doorText}>
                      <span className={styles.doorName}>{info.room}</span>
                      <span className={styles.doorMeta}>{porta.meta}</span>
                      <Audience who={porta.audience} />
                    </span>
                  </MotionLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className={styles.year} aria-labelledby="ano-titulo">
          <h2 id="ano-titulo" className={styles.yearTitle}>
            Seu ano nas estantes
          </h2>
          <p className={styles.yearText}>
            Uma capa por mês, do que mais apareceu nos seus registros. Sem
            metas. <Audience who="Só eu" />
          </p>
          <ol className={styles.months} aria-label="Uma capa por mês">
            {anoEmCapas.map((item) => (
              <li key={item.month}>
                <span
                  className={`${styles.monthCover} ${item.square ? styles.square : ""}`}
                >
                  <Foto src={item.src} width={60} height={90} />
                </span>
                <span className={styles.monthName}>{item.month}</span>
              </li>
            ))}
          </ol>
        </section>

        <RoomFoot
          end="Os cômodos terminam aqui."
          credit="Capas e fotos: Open Library, Wikipédia, Apple e Wikimedia Commons."
        />
      </main>
    </MotionConfig>
  );
}
