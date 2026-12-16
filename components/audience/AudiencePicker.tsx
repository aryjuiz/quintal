"use client";

import { CheckIcon } from "@phosphor-icons/react/ssr";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  AUDIENCES,
  audienceLabel,
  audienceSentence,
  widens,
  type Audience,
} from "lib/audience";
import type { Person } from "models/circle";
import { AudienceConfirm } from "./AudienceConfirm";
import { AudienceIcon } from "./audience-icons";
import styles from "./audience.module.css";

/** A lista aberta: três linhas e, embaixo, a frase de quem vai ler. */
export function AudienceOptions({
  value,
  active,
  members,
  onChoose,
  onKeyDown,
  listRef,
}: {
  value: Audience;
  active: Audience;
  members: Person[];
  onChoose: (audience: Audience) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLUListElement>) => void;
  listRef?: RefObject<HTMLUListElement | null>;
}) {
  return (
    <div className={styles.popup}>
      <ul
        ref={listRef}
        className={styles.list}
        role="listbox"
        aria-label="Quem pode ler?"
        aria-activedescendant={`plateia-${active}`}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {AUDIENCES.map((audience) => (
          <li
            key={audience}
            id={`plateia-${audience}`}
            className={styles.option}
            role="option"
            aria-selected={audience === value}
            data-active={audience === active || undefined}
            onClick={() => onChoose(audience)}
          >
            <AudienceIcon audience={audience} />
            <span>{audienceLabel(audience)}</span>
            {audience === value && (
              <CheckIcon size={16} weight="bold" aria-hidden="true" />
            )}
          </li>
        ))}
      </ul>
      <p className={styles.sentence} aria-live="polite">
        {audienceSentence(active, members)}
      </p>
    </div>
  );
}

/**
 * "Quem pode ler?": uma pílula com a plateia atual que abre uma lista curta.
 * Vai dentro do formulário do composer: manda `audience` sempre e `confirmado`
 * depois do "Dividir". Ao guardar uma plateia maior que a salva, segura o
 * envio e pergunta antes.
 */
export function AudiencePicker({
  saved,
  members,
}: {
  /** A plateia já gravada (ou "private" num momento novo). */
  saved: Audience;
  members: Person[];
}) {
  const [value, setValue] = useState<Audience>(saved);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<Audience>(saved);
  const [confirming, setConfirming] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const confirmField = useRef<HTMLInputElement>(null);
  const confirmed = useRef(false);

  // Segura o envio que amplia a plateia até a pessoa confirmar.
  useEffect(() => {
    const form = field.current?.form;
    if (!form) return;
    const onSubmit = (event: SubmitEvent) => {
      if (confirmed.current) {
        // O React lê o FormData neste mesmo ciclo; limpa logo depois.
        setTimeout(() => {
          confirmed.current = false;
          if (confirmField.current) confirmField.current.value = "";
        }, 0);
        return;
      }
      if (widens(saved, value)) {
        event.preventDefault();
        event.stopPropagation();
        setConfirming(true);
      }
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, [saved, value]);

  // Aberta, a lista tem o foco; toque fora fecha.
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const openList = () => {
    setActive(value);
    setOpen(true);
  };
  const closeToPill = () => {
    setOpen(false);
    pill.current?.focus();
  };
  const choose = (audience: Audience) => {
    setValue(audience);
    closeToPill();
  };
  const move = (step: number) => {
    const index = AUDIENCES.indexOf(active) + step;
    setActive(AUDIENCES[(index + AUDIENCES.length) % AUDIENCES.length]);
  };

  const onListKey = (event: KeyboardEvent<HTMLUListElement>) => {
    switch (event.key) {
      case "ArrowDown":
        move(1);
        break;
      case "ArrowUp":
        move(-1);
        break;
      case "Home":
        setActive(AUDIENCES[0]);
        break;
      case "End":
        setActive(AUDIENCES[AUDIENCES.length - 1]);
        break;
      case "Enter":
      case " ":
        choose(active);
        break;
      case "Escape":
        closeToPill();
        break;
      case "Tab":
        setOpen(false);
        return;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className={styles.picker} ref={root}>
      <input ref={field} type="hidden" name="audience" value={value} />
      <input ref={confirmField} type="hidden" name="confirmado" />
      <button
        ref={pill}
        className={styles.pill}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openList();
          }
        }}
      >
        <span className={styles.face}>
          <AudienceIcon audience={value} size={16} />
          <span className={styles.srOnly}>Quem pode ler: </span>
          <span className={styles.name}>{audienceLabel(value)}</span>
        </span>
      </button>
      {open && (
        <AudienceOptions
          value={value}
          active={active}
          members={members}
          onChoose={choose}
          onKeyDown={onListKey}
          listRef={list}
        />
      )}
      {confirming && (
        <AudienceConfirm
          audience={value}
          members={members}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            confirmed.current = true;
            if (confirmField.current) confirmField.current.value = "1";
            setConfirming(false);
            field.current?.form?.requestSubmit();
          }}
        />
      )}
    </div>
  );
}
