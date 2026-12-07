"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { wrapFocus } from "lib/focus-trap";

const FOCUSABLE =
  "summary, a[href], button:not(:disabled), input:not(:disabled)";

/**
 * Um <details> que fecha com Esc (devolvendo o foco ao botão que o abriu, de
 * forma síncrona), com toque fora e quando o foco sai dele. Se `modalQuery`
 * combina (a folha do calendário em tela estreita), vira diálogo de verdade:
 * Tab não escapa, o foco entra ao abrir e o painel ganha `aria-modal`.
 * O primeiro filho é o <summary>; `open` continua vindo do servidor.
 */
export function DismissableDetails({
  children,
  className,
  open,
  modalQuery,
}: {
  children: ReactNode;
  className?: string;
  open?: boolean;
  modalQuery?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const openedByPerson = useRef(false);

  const isModal = () =>
    modalQuery !== undefined && window.matchMedia(modalQuery).matches;
  const focusables = () =>
    Array.from(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const details = ref.current;
      if (details?.open && !details.contains(event.target as Node)) {
        details.open = false;
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDetailsElement>) {
    const details = ref.current;
    if (!details?.open) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      details.open = false;
      details.querySelector("summary")?.focus();
      return;
    }
    if (event.key === "Tab" && isModal()) {
      const items = focusables();
      const target = wrapFocus(
        items.indexOf(document.activeElement as HTMLElement),
        items.length,
        event.shiftKey,
      );
      if (target !== null) {
        event.preventDefault();
        items[target].focus();
      }
    }
  }

  function handleBlur(event: React.FocusEvent<HTMLDetailsElement>) {
    const next = event.relatedTarget;
    if (
      ref.current?.open &&
      !isModal() &&
      next instanceof Node &&
      !event.currentTarget.contains(next)
    ) {
      ref.current.open = false;
    }
  }

  function handleToggle() {
    const details = ref.current;
    if (!details) return;
    const modal = details.open && isModal();
    details
      .querySelector('[role="dialog"]')
      ?.setAttribute("aria-modal", String(modal));
    if (modal && openedByPerson.current) {
      focusables()
        .find((item) => item.tagName !== "SUMMARY")
        ?.focus();
    }
    openedByPerson.current = false;
  }

  return (
    <details
      ref={ref}
      className={className}
      open={open}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      onToggle={handleToggle}
      onClick={(event) => {
        openedByPerson.current =
          (event.target as Element).closest("summary") !== null;
      }}
    >
      {children}
    </details>
  );
}
