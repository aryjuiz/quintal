"use client";

import type { CSSProperties } from "react";
import {
  CAPAS,
  CORES,
  LETRAS,
  type CapaDiario,
  type CorDiario,
  type EstiloDiario,
  type LetraDiario,
} from "lib/diario";
import styles from "./perfil.module.css";

/**
 * "Seu diário": cor, capa, letra e título. Tudo muda na hora, na capa de
 * cima e na amostra; "Guardar" grava (no protótipo, não grava nada).
 */
export function Personalizar({
  estilo,
  titulo,
  onEstilo,
  onTitulo,
}: {
  estilo: EstiloDiario;
  titulo: string;
  onEstilo: (estilo: EstiloDiario) => void;
  onTitulo: (titulo: string) => void;
}) {
  return (
    <section
      className={styles.personalizar}
      aria-labelledby="seu-diario"
      id="seu-diario-secao"
    >
      <h2 id="seu-diario" className={styles.secao}>
        Seu diário
      </h2>
      <p className={styles.secaoFrase}>
        Aparece no seu diário e no seu perfil. No círculo, todo mundo fica na
        letra de sempre.
      </p>

      <label className={styles.campo}>
        <span className={styles.rotulo}>Título</span>
        <input
          className={styles.entrada}
          value={titulo}
          maxLength={60}
          onChange={(event) => onTitulo(event.target.value)}
        />
      </label>

      <fieldset className={styles.grupo}>
        <legend className={styles.rotulo}>Cor da tinta</legend>
        <div className={styles.cores}>
          {(Object.keys(CORES) as CorDiario[]).map((cor) => (
            <label
              key={cor}
              className={styles.cor}
              style={
                {
                  "--amostra": `light-dark(${CORES[cor].light}, ${CORES[cor].dark})`,
                } as CSSProperties
              }
            >
              <input
                type="radio"
                name="cor"
                checked={estilo.cor === cor}
                onChange={() => onEstilo({ ...estilo, cor })}
              />
              <span className={styles.pingo} aria-hidden="true" />
              {CORES[cor].nome}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.grupo}>
        <legend className={styles.rotulo}>Capa</legend>
        <div className={styles.capas}>
          {(Object.keys(CAPAS) as CapaDiario[]).map((capa) => (
            <label key={capa} className={styles.capaOpcao}>
              <input
                type="radio"
                name="capa"
                checked={estilo.capa === capa}
                onChange={() => onEstilo({ ...estilo, capa })}
              />
              <span
                className={styles.capaMini}
                data-capa={capa}
                aria-hidden="true"
              />
              {CAPAS[capa]}
            </label>
          ))}
          <label className={`${styles.capaOpcao} ${styles.capaFoto}`}>
            <input type="radio" name="capa" disabled />
            <span className={styles.capaMini} aria-hidden="true" />
            Foto
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.grupo}>
        <legend className={styles.rotulo}>Letra da escrita</legend>
        <div className={styles.letras}>
          {(Object.keys(LETRAS) as LetraDiario[]).map((letra) => (
            <label
              key={letra}
              className={styles.letra}
              style={{ "--letra": LETRAS[letra].variavel } as CSSProperties}
            >
              <input
                type="radio"
                name="letra"
                checked={estilo.letra === letra}
                onChange={() => onEstilo({ ...estilo, letra })}
              />
              <span className={styles.letraAmostra}>
                O café esfriou devagar.
              </span>
              <span className={styles.letraNome}>
                <strong>{LETRAS[letra].nome}</strong>
                {LETRAS[letra].descricao}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="button" className={styles.guardar}>
        Guardar
      </button>
    </section>
  );
}
