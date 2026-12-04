"use client";

import { MusicNoteSimpleIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useId, useRef, useState } from "react";
import type { SongSnapshot } from "models/moment-data";
import { ManualSong } from "./ManualSong";
import { Cover, MusicSearch } from "./MusicSearch";
import composer from "./composer.module.css";
import styles from "./music.module.css";

/**
 * O chip "Música" e o painel de busca. A escolha vai no campo oculto `song`
 * (JSON): vazio quer dizer sem música, e ao editar tira a que havia. Esc e um
 * toque fora fecham o painel; Esc e a escolha devolvem o foco ao chip na hora
 * (o modo estrito roda efeitos duas vezes).
 */
export function MusicPicker({
  song,
  onChange,
  open,
  onOpenChange,
}: {
  song: SongSnapshot | null;
  onChange: (song: SongSnapshot | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [manual, setManual] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (open) first.current?.focus();
  }, [open, manual]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onOpenChange(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onOpenChange]);

  function closeAndFocusChip() {
    onOpenChange(false);
    chip.current?.focus();
  }

  function choose(next: SongSnapshot) {
    onChange(next);
    setManual(false);
    closeAndFocusChip();
  }

  return (
    <div className={styles.picker} ref={root}>
      <span className={styles.chipRow}>
        <button
          ref={chip}
          className={`${composer.chip} ${styles.chip}`}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => onOpenChange(!open)}
        >
          {song ? (
            <>
              <Cover song={song} size={28} />
              <span className={styles.srOnly}>Música: </span>
              <span className={styles.chipText}>
                {song.title} — {song.artist}
              </span>
            </>
          ) : (
            <>
              <MusicNoteSimpleIcon size={16} aria-hidden="true" />
              Música
            </>
          )}
        </button>
        {song && (
          <button
            className={styles.remove}
            type="button"
            aria-label="Tirar a música"
            onClick={() => {
              onChange(null);
              chip.current?.focus();
            }}
          >
            <XIcon size={16} aria-hidden="true" />
          </button>
        )}
      </span>
      <input
        type="hidden"
        name="song"
        value={song ? JSON.stringify(song) : ""}
      />

      <div
        className={`${composer.datePanel} ${styles.panel}`}
        id={panelId}
        role="group"
        aria-label="Música do momento"
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          closeAndFocusChip();
        }}
      >
        {manual ? (
          <ManualSong firstRef={first} onChoose={choose} />
        ) : (
          <MusicSearch inputRef={first} onChoose={choose} />
        )}
        <button
          className={composer.textButton}
          type="button"
          onClick={() => setManual(!manual)}
        >
          {manual ? "Voltar para a busca" : "Escrever à mão"}
        </button>
      </div>
    </div>
  );
}
