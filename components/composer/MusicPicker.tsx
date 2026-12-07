"use client";

import { XIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import type { SongSnapshot } from "models/moment-data";
import { ManualSong } from "./ManualSong";
import { Cover, MusicSearch } from "./MusicSearch";
import composer from "./composer.module.css";
import styles from "./music.module.css";

/**
 * O painel de busca de música e, com uma música escolhida, o chip dela. Quem
 * abre o painel quando não há música é o botão Disco (`trigger`), que recebe o
 * foco de volta ao fechar. A escolha vai no campo oculto `song`
 * (JSON): vazio quer dizer sem música, e ao editar tira a que havia. Esc e um
 * toque fora fecham o painel; Esc e a escolha devolvem o foco ao chip na hora
 * (o modo estrito roda efeitos duas vezes).
 */
export function MusicPicker({
  song,
  onChange,
  open,
  onOpenChange,
  trigger,
}: {
  song: SongSnapshot | null;
  onChange: (song: SongSnapshot | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: RefObject<HTMLButtonElement | null>;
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
      const target = event.target as Node;
      // O botão que abre o painel cuida do próprio clique.
      if (root.current?.contains(target) || trigger?.current?.contains(target))
        return;
      onOpenChange(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onOpenChange, trigger]);

  function closeAndFocusChip() {
    onOpenChange(false);
    (chip.current ?? trigger?.current)?.focus();
  }

  function choose(next: SongSnapshot) {
    onChange(next);
    setManual(false);
    closeAndFocusChip();
  }

  return (
    <div className={styles.picker} ref={root}>
      {song && (
        <span className={styles.chipRow}>
          <button
            ref={chip}
            className={`${composer.chip} ${styles.chip}`}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => onOpenChange(!open)}
          >
            <Cover song={song} size={28} />
            <span className={styles.srOnly}>Música: </span>
            <span className={styles.chipText}>
              {song.title} — {song.artist}
            </span>
          </button>
          <button
            className={styles.remove}
            type="button"
            aria-label="Tirar a música"
            onClick={() => {
              onChange(null);
              trigger?.current?.focus();
            }}
          >
            <XIcon size={16} aria-hidden="true" />
          </button>
        </span>
      )}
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
