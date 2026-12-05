import {
  BookOpenIcon,
  BookmarkSimpleIcon,
  CalendarCheckIcon,
  ChatCircleIcon,
  FilmStripIcon,
  VinylRecordIcon,
} from "@phosphor-icons/react/ssr";
import type { Comodo } from "lib/comodo";
import type { EntryAction } from "./Entry";
import styles from "./entry.module.css";

/** A ação do cômodo: "Quero ler", "Quero ver", "Quero ouvir" ou "Vou". */
const WANT = {
  livro: { Icon: BookOpenIcon, label: "Quero ler" },
  filme: { Icon: FilmStripIcon, label: "Quero ver" },
  disco: { Icon: VinylRecordIcon, label: "Quero ouvir" },
  none: { Icon: CalendarCheckIcon, label: "Vou" },
} as const;

function actionOf(action: EntryAction, comodo: Comodo | undefined) {
  if (action === "reply") return { Icon: ChatCircleIcon, label: "Responder" };
  if (action === "save") return { Icon: BookmarkSimpleIcon, label: "Guardar" };
  return comodo && comodo !== "foto" ? WANT[comodo] : WANT.none;
}

/**
 * Ícone com rótulo, sem caixa. No computador aparecem ao passar o mouse ou ao
 * focar o registro; no celular ficam sempre à vista, só com o ícone, e o
 * rótulo segue no aria-label.
 */
export function EntryActions({
  actions,
  comodo,
}: {
  actions: EntryAction[];
  comodo?: Comodo;
}) {
  return (
    <div className={styles.actions}>
      {actions.map((action) => {
        const { Icon, label } = actionOf(action, comodo);
        return (
          <button
            key={action}
            className={styles.action}
            type="button"
            aria-label={label}
          >
            <Icon size={18} aria-hidden="true" />
            <span className={styles.actionLabel} aria-hidden="true">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
