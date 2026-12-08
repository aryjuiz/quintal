"use client";

import { XIcon } from "@phosphor-icons/react/ssr";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { COMODOS } from "lib/comodo";
import {
  isTasteStatus,
  statusLabel,
  type ManualTaste,
  type TasteKind,
} from "lib/taste";
import type { TasteItem } from "models/moment-data";
import { ManualTasteForm } from "./ManualTasteForm";
import type { TasteChoice } from "./taste-choice";
import { groupOf, TASTE_COPY, type PickerGroup } from "./taste-copy";
import { TasteCover } from "./TasteCover";
import { TasteFields } from "./TasteFields";
import { TasteSearch } from "./TasteSearch";
import composer from "./composer.module.css";
import music from "./music.module.css";
import styles from "./taste.module.css";

type View = "search" | "manual" | "details";

/**
 * O painel do livro (ou do filme e da série) do momento e, com uma obra do
 * grupo escolhida, o chip dela. Sem obra, o painel abre na busca; com obra, no
 * status e na nota. Um momento tem uma obra só: o composer guarda a escolha e
 * o campo oculto `taste`, e cada seletor mostra só o que é do seu grupo. Esc e
 * um toque fora fecham; Esc e "Pronto" devolvem o foco ao chip na hora (o
 * modo estrito roda efeitos duas vezes).
 */
export function TastePicker({
  group,
  choice: anyChoice,
  onChange,
  open,
  onOpenChange,
  trigger,
}: {
  group: PickerGroup;
  choice: TasteChoice | null;
  onChange: (choice: TasteChoice | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: RefObject<HTMLButtonElement | null>;
}) {
  const copy = TASTE_COPY[group];
  const choice =
    anyChoice && groupOf(anyChoice.item.kind) === group ? anyChoice : null;
  const film = group === "film";
  const [view, setView] = useState<View>(choice ? "details" : "search");
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const panelId = useId();
  const current: View = choice ? view : view === "details" ? "search" : view;

  useEffect(() => {
    if (!open) return;
    if (first.current) {
      first.current.focus();
      return;
    }
    // No status e na nota: o foco vai para o status marcado.
    panel.current?.querySelector<HTMLElement>("input:checked")?.focus();
  }, [open, current]);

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

  function pick(item: TasteChoice["item"]) {
    // Trocar a obra mantém status e nota, se o status servir para o tipo novo.
    const keep = choice && isTasteStatus(item.kind, choice.status);
    onChange({
      item,
      status: keep ? choice.status : "done",
      rating: choice?.rating ?? null,
    });
    setView("details");
  }

  const pickManual = (manual: ManualTaste, kind: TasteKind) =>
    pick({ id: null, kind, provider: "manual", coverUrl: null, ...manual });

  return (
    <div
      className={music.picker}
      ref={root}
      style={{ "--cor": COMODOS[copy.comodo].color } as CSSProperties}
    >
      {choice && (
        <span className={music.chipRow}>
          <button
            ref={chip}
            className={`${composer.chip} ${music.chip} ${styles.chip}`}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              setView("details");
              onOpenChange(!open);
            }}
          >
            <TasteCover
              coverUrl={choice.item.coverUrl}
              width={20}
              film={film}
            />
            <span className={music.srOnly}>{copy.chipLabel}</span>
            <span className={music.chipText}>{choice.item.title}</span>
            <span className={styles.chipStatus}>
              {statusLabel(choice.item.kind, choice.status)}
            </span>
          </button>
          <button
            className={music.remove}
            type="button"
            aria-label={copy.remove}
            onClick={() => {
              onChange(null);
              onOpenChange(false);
              setView("search");
              trigger?.current?.focus();
            }}
          >
            <XIcon size={16} aria-hidden="true" />
          </button>
        </span>
      )}

      <div
        ref={panel}
        className={`${composer.datePanel} ${music.panel} ${styles.panel}`}
        id={panelId}
        role="group"
        aria-label={copy.group}
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          closeAndFocusChip();
        }}
      >
        {current === "details" && choice ? (
          <>
            <TasteFields
              kind={choice.item.kind}
              status={choice.status}
              rating={choice.rating}
              onChange={(next) => onChange({ ...choice, ...next })}
            />
            <span className={styles.actions}>
              <button
                className={music.use}
                type="button"
                onClick={closeAndFocusChip}
              >
                Pronto
              </button>
              <button
                className={composer.textButton}
                type="button"
                onClick={() => setView("search")}
              >
                {copy.change}
              </button>
            </span>
          </>
        ) : (
          <>
            {current === "manual" ? (
              <ManualTasteForm
                copy={copy}
                firstRef={first}
                onChoose={pickManual}
              />
            ) : (
              <TasteSearch
                copy={copy}
                inputRef={first}
                onChoose={(item: TasteItem) => pick(item)}
              />
            )}
            <button
              className={composer.textButton}
              type="button"
              onClick={() =>
                setView(current === "manual" ? "search" : "manual")
              }
            >
              {current === "manual" ? "Voltar para a busca" : "Escrever à mão"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
