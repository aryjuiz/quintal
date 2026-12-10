"use client";

import { useLuz } from "./Cena";
import styles from "./cena.module.css";

/*
 * Os objetos que ficam entre os itens. Desenhos simples, na escala de uma
 * capa (60 × 90 num livro ou fita, 90 × 90 num disco), sempre decorativos:
 * quem chama já os esconde do leitor de tela.
 */

/** O abajur da Biblioteca: acende com a luz "abajur" e ilumina a vizinhança. */
export function Abajur() {
  const { luz } = useLuz();
  const aceso = luz === "abajur";
  return (
    <span className={styles.objeto} data-aceso={aceso || undefined}>
      {aceso ? <span className={`${styles.brilho} ${styles.quente}`} /> : null}
      <svg viewBox="0 0 60 90" className={styles.desenho}>
        <ellipse cx="30" cy="87" rx="13" ry="3" fill="#2d2118" />
        <rect x="28" y="50" width="4" height="37" rx="1" fill="#a07c43" />
        <rect x="22" y="80" width="16" height="6" rx="2" fill="#7a5a2c" />
        {aceso ? (
          <ellipse cx="30" cy="52" rx="15" ry="3" fill="#fff4cf" />
        ) : null}
        <path
          d="M14 52 L46 52 L39 22 L21 22 Z"
          fill={aceso ? "#ffe3a3" : "#e6d2a6"}
        />
        <path d="M14 52 L46 52 L45 49 L15 49 Z" fill="#c9a25b" opacity=".6" />
      </svg>
    </span>
  );
}

/** A vela: a luz "vela" acende a chama, que treme de leve. */
export function Vela() {
  const { luz } = useLuz();
  const acesa = luz === "vela";
  return (
    <span className={styles.objeto} data-aceso={acesa || undefined}>
      {acesa ? <span className={`${styles.brilho} ${styles.chama}`} /> : null}
      <svg viewBox="0 0 60 90" className={styles.desenho}>
        <ellipse cx="30" cy="87" rx="14" ry="3" fill="#6d5a3d" />
        <rect x="24" y="52" width="12" height="34" rx="2" fill="#f1e6cf" />
        <rect x="24" y="52" width="4" height="34" fill="#fff" opacity=".35" />
        <path d="M30 52 L30 47" stroke="#2d2118" strokeWidth="1.2" />
        {acesa ? (
          <g className={styles.labareda}>
            <path
              d="M30 31 C35 39 35 45 30 47 C25 45 25 39 30 31 Z"
              fill="#ffb347"
            />
            <path
              d="M30 37 C32 41 32 44 30 45.5 C28 44 28 41 30 37 Z"
              fill="#fff3c4"
            />
          </g>
        ) : null}
      </svg>
    </span>
  );
}

export function Planta() {
  return (
    <span className={styles.objeto}>
      <svg viewBox="0 0 60 90" className={styles.desenho}>
        <path
          d="M30 66 C18 54 12 44 16 36 C24 42 28 52 30 66 Z"
          fill="#3f7a4c"
        />
        <path
          d="M30 66 C42 52 48 42 44 32 C36 40 32 52 30 66 Z"
          fill="#4f8f5a"
        />
        <path
          d="M30 66 C28 50 26 38 30 26 C35 38 33 52 30 66 Z"
          fill="#5fa067"
        />
        <path
          d="M30 66 C22 60 14 58 8 60 C16 52 26 58 30 66 Z"
          fill="#356b43"
        />
        <path d="M18 64 L42 64 L38 88 L22 88 Z" fill="#a85f3c" />
        <rect x="16" y="62" width="28" height="5" rx="1" fill="#bd6f48" />
      </svg>
    </span>
  );
}

export function Xicara() {
  return (
    <span className={styles.objeto}>
      <svg viewBox="0 0 60 90" className={styles.desenho}>
        <path
          d="M24 52 C21 47 27 45 24 40 M33 52 C30 47 36 45 33 40"
          stroke="#d9cbb5"
          strokeWidth="1.4"
          fill="none"
          opacity=".55"
        />
        <ellipse cx="29" cy="86" rx="20" ry="3" fill="#e8e1d4" />
        <path
          d="M15 58 L43 58 L40 82 C40 85 37 86 34 86 L24 86 C21 86 18 85 18 82 Z"
          fill="#f4efe6"
        />
        <path
          d="M43 63 C51 63 51 75 41 75"
          stroke="#f4efe6"
          strokeWidth="3.2"
          fill="none"
        />
        <ellipse cx="29" cy="58" rx="14" ry="2.4" fill="#5a3a24" />
      </svg>
    </span>
  );
}

export function Pipoca() {
  return (
    <span className={styles.objeto}>
      <svg viewBox="0 0 60 90" className={styles.desenho}>
        <g fill="#fff3d6">
          <circle cx="20" cy="44" r="6" />
          <circle cx="30" cy="40" r="7" />
          <circle cx="40" cy="44" r="6" />
          <circle cx="25" cy="36" r="5" />
          <circle cx="36" cy="35" r="5" />
        </g>
        <g fill="#f2c94c" opacity=".7">
          <circle cx="27" cy="42" r="2" />
          <circle cx="38" cy="39" r="1.6" />
        </g>
        <path d="M13 46 L47 46 L42 88 L18 88 Z" fill="#f6f1ea" />
        <path
          d="M19 46 L24 46 L25.5 88 L21 88 Z M30 46 L35 46 L34 88 L29.5 88 Z M41 46 L46 46 L41.5 88 L38 88 Z"
          fill="#c8323e"
        />
      </svg>
    </span>
  );
}

/** A plaquinha de balcão da locadora. */
export function Plaquinha() {
  return (
    <span className={styles.objeto}>
      <svg viewBox="0 0 60 90" className={styles.desenho}>
        <path
          d="M22 88 L30 60 L38 88"
          stroke="#6b5d4f"
          strokeWidth="2"
          fill="none"
        />
        <rect x="6" y="52" width="48" height="30" rx="2" fill="#f7f1e3" />
        <rect
          x="8.5"
          y="54.5"
          width="43"
          height="25"
          rx="1"
          fill="none"
          stroke="#c8323e"
          strokeWidth="1"
        />
        <text
          x="30"
          y="65"
          textAnchor="middle"
          fontSize="7.2"
          fontFamily="var(--font-ui)"
          fontWeight="600"
          fill="#24201d"
        >
          Seja gentil,
        </text>
        <text
          x="30"
          y="74.5"
          textAnchor="middle"
          fontSize="7.2"
          fontFamily="var(--font-ui)"
          fontWeight="600"
          fill="#24201d"
        >
          rebobine
        </text>
      </svg>
    </span>
  );
}

export function Fone() {
  return (
    <span className={styles.objeto}>
      <svg viewBox="0 0 90 90" className={styles.desenho}>
        <ellipse cx="45" cy="87" rx="13" ry="2.6" fill="#1c1c22" />
        <rect x="43.5" y="52" width="3" height="35" fill="#4a4a56" />
        <path
          d="M33 62 C33 44 57 44 57 62"
          stroke="#2f2f38"
          strokeWidth="4"
          fill="none"
        />
        <rect x="29" y="59" width="9" height="15" rx="4" fill="#2f2f38" />
        <rect x="52" y="59" width="9" height="15" rx="4" fill="#2f2f38" />
        <rect
          x="31"
          y="61.5"
          width="4"
          height="10"
          rx="2"
          fill="#8f8fa3"
          opacity=".45"
        />
      </svg>
    </span>
  );
}

export function CaixaDeSom() {
  const { girando } = useLuz();
  return (
    <span className={styles.objeto} data-girando={girando || undefined}>
      <svg viewBox="0 0 90 90" className={styles.desenho}>
        <path
          d="M58 70 C50 62 46 54 50 48 C56 52 58 60 58 70 Z"
          fill="#3f7a4c"
        />
        <path
          d="M58 70 C66 60 72 54 76 52 C74 60 66 66 58 70 Z"
          fill="#5fa067"
        />
        <path d="M50 70 L66 70 L63 88 L53 88 Z" fill="#a85f3c" />
        <rect x="12" y="44" width="32" height="44" rx="3" fill="#5b3b24" />
        <rect x="14.5" y="46.5" width="27" height="39" rx="2" fill="#24201f" />
        <circle cx="28" cy="55" r="4" fill="#3a3533" />
        <circle cx="28" cy="72" r="9" fill="#3a3533" />
        <circle className={styles.cone} cx="28" cy="72" r="5" fill="#57504b" />
        <circle cx="28" cy="72" r="1.8" fill="#7a716b" />
      </svg>
    </span>
  );
}

/** O letreiro de neon da Locadora: na luz RGB, troca de cor junto. */
export function Letreiro() {
  return (
    <p className={styles.letreiro} aria-hidden="true">
      aberta até tarde
    </p>
  );
}

/** O globo espelhado da Discoteca, pendurado no teto, e as manchas de luz. */
export function Globo() {
  const { luz } = useLuz();
  if (luz !== "globo")
    return <span className={styles.refletores} aria-hidden="true" />;
  return (
    <>
      <span className={styles.manchas} aria-hidden="true" />
      <span className={styles.globo} aria-hidden="true" />
    </>
  );
}
