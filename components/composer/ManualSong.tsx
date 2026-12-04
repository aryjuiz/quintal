"use client";

import { useId, useState, type KeyboardEvent, type RefObject } from "react";
import { manualSong } from "lib/song";
import type { SongSnapshot } from "models/moment-data";
import styles from "./music.module.css";

/**
 * Título, artista e um link opcional, para quando a busca não acha a música
 * ou está fora do ar. Sem `name` nos campos: só o campo oculto `song` vai
 * para o servidor (e o <form> do composer não pode ter outro <form> dentro).
 */
export function ManualSong({
  firstRef,
  onChoose,
}: {
  firstRef: RefObject<HTMLInputElement | null>;
  onChoose: (song: SongSnapshot) => void;
}) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  function submit() {
    const result = manualSong({ title, artist, link });
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setError(null);
    onChoose(result.song);
  }

  // Enter usa a música; sem isso, enviaria o momento.
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    submit();
  }

  const described = error ? errorId : undefined;

  return (
    <div className={styles.manual}>
      <label className={styles.field}>
        <span className={styles.label}>Música</span>
        <input
          ref={firstRef}
          className={styles.input}
          value={title}
          maxLength={200}
          autoComplete="off"
          aria-describedby={described}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Quem canta</span>
        <input
          className={styles.input}
          value={artist}
          maxLength={200}
          autoComplete="off"
          aria-describedby={described}
          onChange={(event) => setArtist(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Link para ouvir (opcional)</span>
        <input
          className={styles.input}
          // Texto, não type="url": campo inválido barraria o envio do momento.
          inputMode="url"
          value={link}
          autoComplete="off"
          placeholder="https://"
          aria-describedby={described}
          onChange={(event) => setLink(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </label>
      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
      <button className={styles.use} type="button" onClick={submit}>
        Usar esta música
      </button>
    </div>
  );
}
