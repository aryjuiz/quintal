"use client";

import { useId, useState, type KeyboardEvent, type RefObject } from "react";
import { manualTaste, type ManualTaste } from "lib/taste";
import type { TasteCopy } from "./taste-copy";
import music from "./music.module.css";
import styles from "./taste.module.css";

/**
 * Título, autor e ano, para quando a busca não acha o livro ou está fora do
 * ar. Sem `name` nos campos: só o campo oculto `taste` vai para o servidor.
 */
export function ManualTasteForm({
  copy,
  firstRef,
  onChoose,
}: {
  copy: TasteCopy;
  firstRef: RefObject<HTMLInputElement | null>;
  onChoose: (item: ManualTaste) => void;
}) {
  const [title, setTitle] = useState("");
  const [creator, setCreator] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  function submit() {
    const result = manualTaste({ title, creator, year });
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setError(null);
    onChoose(result.item);
  }

  // Enter usa o livro; sem isso, enviaria o momento.
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    submit();
  }

  const described = error ? errorId : undefined;
  const fields = [
    { label: "Título", value: title, set: setTitle, ref: firstRef },
    { label: copy.creatorLabel, value: creator, set: setCreator },
  ];

  return (
    <div className={music.manual}>
      {fields.map((field) => (
        <label key={field.label} className={styles.field}>
          <span className={styles.label}>{field.label}</span>
          <input
            ref={field.ref}
            className={music.input}
            value={field.value}
            maxLength={200}
            autoComplete="off"
            aria-describedby={described}
            onChange={(event) => field.set(event.target.value)}
            onKeyDown={onKeyDown}
          />
        </label>
      ))}
      <label className={styles.field}>
        <span className={styles.label}>Ano (opcional)</span>
        <input
          className={`${music.input} ${styles.year}`}
          inputMode="numeric"
          value={year}
          maxLength={4}
          autoComplete="off"
          aria-describedby={described}
          onChange={(event) => setYear(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </label>
      {error && (
        <p className={music.error} id={errorId} role="alert">
          {error}
        </p>
      )}
      <button className={music.use} type="button" onClick={submit}>
        {copy.use}
      </button>
    </div>
  );
}
