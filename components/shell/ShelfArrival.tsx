"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import styles from "./shelf.module.css";

const SPRING = { type: "spring", stiffness: 260, damping: 24 } as const;

/**
 * A capa mais nova da estante. Guardar recarrega a página com `?salvo=1`
 * (um `layoutId` não atravessa a navegação), então a capa entra na prateleira
 * com uma mola, ganha um contorno anil por 1,6 s e, no celular, o ícone
 * Cômodos da barra de baixo pulsa uma vez. Em qualquer outra visita, e com
 * movimento reduzido, ela só está lá: a frase da estante diz o que entrou.
 */
export function ShelfArrival({
  coverId,
  reduced,
  children,
}: {
  coverId: string | null;
  /** Para teste; no app vem da preferência do aparelho. */
  reduced?: boolean;
  children: ReactNode;
}) {
  const prefersReduced = useReducedMotion();
  const saved = useSearchParams()?.get("salvo") === "1";
  const still = reduced ?? prefersReduced ?? false;
  const arriving = coverId !== null && saved && !still;

  useEffect(() => {
    if (!arriving) return;
    const icon = document.querySelector("[data-comodos-icon]");
    if (!icon) return;
    const pulse = animate(
      icon,
      { scale: [1, 1.22, 1] },
      { duration: 0.5, ease: "easeOut" },
    );
    return () => pulse.stop();
  }, [arriving]);

  if (coverId === null) return null;
  return (
    <motion.li
      className={styles.cover}
      data-cover={coverId}
      data-arriving={arriving ? "" : undefined}
      initial={arriving ? { x: -24, opacity: 0 } : false}
      animate={{ x: 0, opacity: 1 }}
      transition={SPRING}
    >
      {children}
    </motion.li>
  );
}
