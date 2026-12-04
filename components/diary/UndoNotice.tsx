"use client";

import { useActionState } from "react";
import {
  restoreMomentAction,
  type ActionResult,
} from "app/(app)/diario/actions";
import { Notice } from "./Notice";
import styles from "./diary.module.css";

const initial: ActionResult = { ok: true };

/** Depois de excluir: "Momento excluído." com o botão "Desfazer". */
export function UndoNotice({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(
    restoreMomentAction,
    initial,
  );
  return (
    <Notice>
      {state.ok ? (
        <>
          <p className={styles.noticeText}>Momento excluído.</p>
          <form action={formAction}>
            <input type="hidden" name="id" value={id} />
            <button className={styles.undo} type="submit" disabled={pending}>
              Desfazer
            </button>
          </form>
        </>
      ) : (
        <p className={styles.noticeText}>{state.message}</p>
      )}
    </Notice>
  );
}
