"use client";

import {
  BookOpenIcon,
  FilmSlateIcon,
  ImagesIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react/ssr";
import type { ComponentType, Ref } from "react";
import { COMODOS, type Comodo } from "lib/comodo";
import styles from "./composer.module.css";

const TOOLS: Record<
  Comodo,
  {
    label: string;
    Icon: ComponentType<{ size?: number; "aria-hidden"?: true }>;
  }
> = {
  livro: { label: "Livro", Icon: BookOpenIcon },
  filme: { label: "Filme", Icon: FilmSlateIcon },
  disco: { label: "Disco", Icon: VinylRecordIcon },
  foto: { label: "Fotos", Icon: ImagesIcon },
};

/**
 * Um botão por tipo de objeto que já tem recurso pronto, na cor do cômodo.
 * Quem não tem recurso não aparece: nada de botão morto.
 */
export function ComposerTools({
  available,
  expanded,
  onChoose,
  refs = {},
}: {
  available: Comodo[];
  /** O tipo cujo painel está aberto, se houver. */
  expanded?: Comodo | null;
  onChoose?: (comodo: Comodo) => void;
  /** O botão de cada tipo, para o painel devolver o foco a ele. */
  refs?: Partial<Record<Comodo, Ref<HTMLButtonElement>>>;
}) {
  return (
    <>
      {available.map((comodo) => {
        const { label, Icon } = TOOLS[comodo];
        return (
          <button
            key={comodo}
            ref={refs[comodo]}
            className={styles.tool}
            style={{ color: COMODOS[comodo].color }}
            type="button"
            aria-label={label}
            title={label}
            // Fotos abre o seletor do sistema, não um painel.
            aria-expanded={
              onChoose && comodo !== "foto" ? expanded === comodo : undefined
            }
            onClick={() => onChoose?.(comodo)}
          >
            <Icon size={22} aria-hidden />
          </button>
        );
      })}
    </>
  );
}
