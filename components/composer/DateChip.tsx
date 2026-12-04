"use client";

import { ClockIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useId, useRef, useState } from "react";
import type { Precision } from "lib/dates";
import {
  describeLocalInput,
  localInputType,
  reshapeLocalInput,
  zonedInputValue,
} from "lib/local-input";
import styles from "./composer.module.css";

const PRECISIONS: { value: Precision; label: string }[] = [
  { value: "minute", label: "Dia e hora" },
  { value: "day", label: "Só o dia" },
  { value: "month", label: "Só o mês" },
  { value: "year", label: "Só o ano" },
];

/**
 * O estado do chip de data. Campo vazio quer dizer agora (o servidor completa);
 * ao abrir, a data começa em agora, no fuso dado, para mudar só o que precisa.
 * Sem min/max no campo: com o painel fechado, o navegador barraria o envio sem
 * mostrar o porquê. O servidor recusa futuro e antes de 1900 em português.
 */
export function useDateChoice(
  tz: string,
  initial: { local?: string; precision?: Precision; editing?: boolean } = {},
) {
  // Ao editar, a data nunca fica vazia: o que se guarda é o que a tela mostra.
  const editing = initial.editing ?? false;
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(initial.local ?? "");
  const [precision, setPrecision] = useState<Precision>(
    initial.precision ?? "minute",
  );
  const nowIn = (p: Precision) => zonedInputValue(new Date(), tz, p);

  return {
    open,
    local,
    precision,
    setLocal(value: string) {
      if (editing && value === "") return;
      setLocal(value);
    },
    openPanel() {
      if (local === "") setLocal(nowIn(precision));
      setOpen(true);
    },
    close() {
      setOpen(false);
    },
    choosePrecision(next: Precision) {
      setPrecision(next);
      setLocal(local === "" ? nowIn(next) : reshapeLocalInput(local, next));
    },
    backToNow() {
      // Novo momento: vazio quer dizer agora. Editar: um agora explícito, para
      // data, fuso e precisão chegarem juntos ao servidor.
      setLocal(editing ? nowIn("minute") : "");
      setPrecision("minute");
      setOpen(false);
    },
  };
}

export type DateChoice = ReturnType<typeof useDateChoice>;

/** O chip "Agora", que abre a data e a precisão. */
export function DateChip({ choice, tz }: { choice: DateChoice; tz: string }) {
  const input = useRef<HTMLInputElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { open, local, precision } = choice;

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const currentYear = new Date().getFullYear();

  return (
    <>
      <button
        ref={chip}
        className={styles.chip}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? choice.close() : choice.openPanel())}
      >
        <ClockIcon size={16} aria-hidden="true" />
        {describeLocalInput(local, precision, currentYear)}
      </button>
      <input type="hidden" name="occurred_tz" value={tz} />
      <div
        className={styles.datePanel}
        id={panelId}
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          choice.close();
          // Síncrono: o botão já está visível, e o modo estrito roda efeitos duas vezes.
          chip.current?.focus();
        }}
      >
        <fieldset className={styles.precisions}>
          <legend className={styles.legend}>Quando foi?</legend>
          {PRECISIONS.map((option) => (
            <label key={option.value} className={styles.option}>
              <input
                type="radio"
                name="occurred_precision"
                value={option.value}
                checked={precision === option.value}
                onChange={() => choice.choosePrecision(option.value)}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
        <label className={styles.dateField}>
          <span className={styles.legend}>Data</span>
          <input
            ref={input}
            className={styles.dateInput}
            type={localInputType(precision)}
            name="occurred_local"
            value={local}
            inputMode={precision === "year" ? "numeric" : undefined}
            onChange={(event) => choice.setLocal(event.target.value)}
          />
        </label>
        <button
          className={styles.textButton}
          type="button"
          onClick={choice.backToNow}
        >
          Voltar para agora
        </button>
      </div>
    </>
  );
}
