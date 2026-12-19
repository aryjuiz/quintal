"use client";

import { MapPinIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { COMODOS } from "lib/comodo";
import { placeLabel, type Place } from "lib/place";
import { PlaceSearch } from "./PlaceSearch";
import composer from "./composer.module.css";
import styles from "./place.module.css";

/**
 * O botão de lugar, o painel de busca e, com um lugar escolhido, o chip dele.
 * A escolha vai no campo oculto `place` (JSON com o id do catálogo): vazio quer
 * dizer sem lugar, e ao editar tira o que havia. Esc, a escolha e um toque fora
 * fecham o painel; o foco volta ao chip (ou ao botão) na hora, de forma
 * síncrona, porque o modo estrito roda efeitos duas vezes.
 */
export function PlacePicker({
  place,
  onChange,
  open,
  onOpenChange,
}: {
  place: Place | null;
  onChange: (place: Place | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      // O botão que abre o painel cuida do próprio clique.
      if (root.current?.contains(target) || button.current?.contains(target)) {
        return;
      }
      onOpenChange(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onOpenChange]);

  // Escolhido o lugar, o chip acabou de aparecer: o foco vai para ele depois
  // do render (síncrono, sem requestAnimationFrame: o modo estrito repete efeitos).
  const chosen = useRef(false);
  useLayoutEffect(() => {
    if (!chosen.current || !place) return;
    chosen.current = false;
    chip.current?.focus();
  }, [place]);

  function closeAndFocus() {
    onOpenChange(false);
    (chip.current ?? button.current)?.focus();
  }

  return (
    <div className={styles.picker} ref={root}>
      <button
        ref={button}
        className={composer.tool}
        style={{ color: COMODOS.foto.color }}
        type="button"
        aria-label="Lugar"
        title="Lugar"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
      >
        <MapPinIcon size={22} aria-hidden="true" />
      </button>
      {place && (
        <span className={styles.chipRow}>
          <button
            ref={chip}
            className={`${composer.chip} ${styles.chip}`}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => onOpenChange(!open)}
          >
            <MapPinIcon size={16} aria-hidden="true" />
            <span className={styles.srOnly}>Lugar: </span>
            <span className={styles.chipText}>{placeLabel(place)}</span>
          </button>
          <button
            className={styles.remove}
            type="button"
            aria-label="Tirar o lugar"
            title="Tirar"
            onClick={() => {
              onChange(null);
              button.current?.focus();
            }}
          >
            <XIcon size={16} aria-hidden="true" />
          </button>
        </span>
      )}
      <input
        type="hidden"
        name="place"
        value={place ? JSON.stringify({ placeId: place.id }) : ""}
      />

      <div
        className={`${composer.datePanel} ${styles.panel}`}
        id={panelId}
        role="group"
        aria-label="Lugar do momento"
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          closeAndFocus();
        }}
      >
        <PlaceSearch
          inputRef={first}
          initialPrecision={place?.precision}
          onChoose={(picked) => {
            chosen.current = true;
            onChange(picked);
            closeAndFocus();
          }}
        />
      </div>
    </div>
  );
}
