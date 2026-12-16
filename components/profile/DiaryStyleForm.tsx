"use client";

import { useActionState, type CSSProperties } from "react";
import {
  updateDiaryStyleAction,
  type DiaryStyleState,
} from "app/(app)/eu/actions";
import {
  CAPAS,
  CORES,
  LETRAS,
  type CapaDiario,
  type CorDiario,
  type EstiloDiario,
  type LetraDiario,
} from "lib/diario";
import capa from "./capa.module.css";
import styles from "./diary-style.module.css";

const initial: DiaryStyleState = { ok: true };

/**
 * "Seu diário": cor da tinta, capa e letra da escrita. São rádios nativos
 * dentro de um formulário, então funciona sem script; "Guardar" grava.
 */
export function DiaryStyleForm({ estilo }: { estilo: EstiloDiario }) {
  const [state, formAction, pending] = useActionState(
    updateDiaryStyleAction,
    initial,
  );

  return (
    <form className={styles.form} action={formAction}>
      <p className={styles.frase}>
        Aparece no seu diário e no seu perfil. No círculo, todo mundo fica na
        letra de sempre.
      </p>

      <fieldset className={styles.grupo}>
        <legend className={styles.rotulo}>Cor da tinta</legend>
        <div className={styles.opcoes}>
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
                value={cor}
                defaultChecked={estilo.cor === cor}
              />
              <span className={styles.pingo} aria-hidden="true" />
              {CORES[cor].nome}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.grupo}>
        <legend className={styles.rotulo}>Capa</legend>
        <div className={styles.opcoes}>
          {(Object.keys(CAPAS) as CapaDiario[]).map((valor) => (
            <label key={valor} className={styles.capaOpcao}>
              <input
                type="radio"
                name="capa"
                value={valor}
                defaultChecked={estilo.capa === valor}
              />
              <span
                className={`${capa.capaMini} ${styles.capaMini}`}
                data-capa={valor}
                aria-hidden="true"
              />
              {CAPAS[valor]}
            </label>
          ))}
          <label className={`${styles.capaOpcao} ${styles.capaFoto}`}>
            <input type="radio" name="capa" value="foto" disabled />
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
                value={letra}
                defaultChecked={estilo.letra === letra}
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

      {!state.ok && (
        <p className={styles.erro} role="alert">
          {state.message}
        </p>
      )}
      {state.ok && state.saved && (
        <p className={styles.salvo} role="status">
          Diário guardado.
        </p>
      )}
      <button className={styles.guardar} type="submit" disabled={pending}>
        Guardar
      </button>
    </form>
  );
}
