"use client";

import {
  DotsThreeIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useActionState } from "react";
import {
  deleteMomentAction,
  type ActionResult,
} from "app/(app)/diario/actions";
import { DismissableDetails } from "components/ui/DismissableDetails";
import styles from "./moment.module.css";

const initial: ActionResult = { ok: true };

/** "Editar" e "Excluir" num <details>: abre com Enter ou espaço e fecha com Esc ou toque fora. */
export function MomentMenu({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(
    deleteMomentAction,
    initial,
  );
  return (
    <>
      <DismissableDetails className={styles.menu}>
        <summary className={styles.menuButton} aria-label="Opções do momento">
          <DotsThreeIcon size={22} weight="bold" aria-hidden="true" />
        </summary>
        <div className={styles.menuList}>
          <Link className={styles.menuItem} href={`/diario/${id}/editar`}>
            <PencilSimpleIcon size={18} aria-hidden="true" />
            Editar
          </Link>
          <form action={formAction}>
            <input type="hidden" name="id" value={id} />
            <button
              className={styles.menuItem}
              type="submit"
              disabled={pending}
            >
              <TrashIcon size={18} aria-hidden="true" />
              Excluir
            </button>
          </form>
        </div>
      </DismissableDetails>
      {!state.ok && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
    </>
  );
}
