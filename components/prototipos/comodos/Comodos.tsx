"use client";

import { Lock } from "@phosphor-icons/react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";
import Audience, { type Plateia } from "../compartilhado/Audience";
import { RoomFoot } from "../compartilhado/Chrome";
import Foto from "../compartilhado/Foto";
import { spring } from "../compartilhado/motion";
import {
  anoEmCapas,
  ArteBiblioteca,
  ArteDiscoteca,
  ArteLocadora,
  ArteVaral,
} from "./Portas";
import styles from "./comodos.module.css";

type Porta = {
  href: string;
  name: string;
  meta: string;
  audience: Plateia;
  className: string;
  art: ReactNode;
};

const portas: Porta[] = [
  {
    href: "/prototipos/biblioteca",
    name: "Biblioteca",
    meta: "Torto Arado entrou ontem",
    audience: "Meu círculo",
    className: styles.doorBooks,
    art: <ArteBiblioteca />,
  },
  {
    href: "/prototipos/locadora",
    name: "Locadora",
    meta: "Central do Brasil, revisto",
    audience: "Meu círculo",
    className: styles.doorFilms,
    art: <ArteLocadora />,
  },
  {
    href: "/prototipos/discoteca",
    name: "Discoteca",
    meta: "Tocando: Clube da Esquina",
    audience: "Só eu",
    className: styles.doorMusic,
    art: <ArteDiscoteca />,
  },
  {
    href: "/prototipos/varal",
    name: "Varal",
    meta: "Pampulha, fim de tarde",
    audience: "Só eu",
    className: styles.doorLine,
    art: <ArteVaral />,
  },
];

const MotionLink = motion.create(Link);

export default function Comodos() {
  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.page}>
        <header className={styles.head}>
          <span className={styles.avatar} aria-hidden="true">
            A
          </span>
          <div>
            <p className={styles.kicker}>Cadernos da Ana</p>
            <h1 className={styles.title}>Cômodos</h1>
          </div>
        </header>

        <main id="conteudo">
          <nav aria-label="Cômodos">
            <ul className={styles.doors}>
              {portas.map((porta, index) => (
                <motion.li
                  key={porta.href}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...spring, delay: 0.05 * index }}
                >
                  <MotionLink
                    href={porta.href}
                    className={`${styles.door} ${porta.className}`}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.97 }}
                    transition={spring}
                  >
                    {porta.art}
                    <span className={styles.doorName}>{porta.name}</span>
                    <span className={styles.doorMeta}>{porta.meta}</span>
                    <span className={styles.doorBadge}>
                      <Audience who={porta.audience} />
                    </span>
                  </MotionLink>
                </motion.li>
              ))}
            </ul>
          </nav>

          <motion.article
            className={styles.year}
            aria-labelledby="ano-titulo"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring, delay: 0.25 }}
          >
            <p className={styles.yearKicker}>
              <Lock size={14} weight="bold" aria-hidden="true" />
              Só você vê
            </p>
            <h2 id="ano-titulo" className={styles.yearTitle}>
              Seu ano nas estantes
            </h2>
            <p className={styles.yearText}>
              As capas de cada mês, o gênero que você mais visitou e o livro em
              que mais escreveu. Sem metas.
            </p>
            <ol className={styles.months} aria-label="Uma capa por mês">
              {anoEmCapas.map((item) => (
                <li key={item.month}>
                  <span
                    className={`${styles.monthCover} ${item.round ? styles.round : ""}`}
                  >
                    <Foto src={item.src} width={60} height={90} />
                  </span>
                  <span className={styles.monthName}>{item.month}</span>
                </li>
              ))}
            </ol>
          </motion.article>
        </main>

        <RoomFoot credit="Capas e fotos: Open Library, Wikipédia, Apple e Wikimedia Commons." />
      </div>
    </MotionConfig>
  );
}
