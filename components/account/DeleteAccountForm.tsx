"use client";

import { TrashIcon } from "@phosphor-icons/react/ssr";
import { useActionState } from "react";
import {
  requestDeletionAction,
  type DeletionState,
} from "app/(conta)/conta/actions";
import form from "components/form.module.css";
import styles from "./account.module.css";

const initial: DeletionState = { ok: true };

/** Pede a palavra "excluir"; quem confere é a action, no servidor. */
export function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState(
    requestDeletionAction,
    initial,
  );

  return (
    <form className={form.form} action={formAction}>
      <div className={form.field}>
        <label className={form.label} htmlFor="confirmacao">
          Para confirmar, digite excluir
        </label>
        <input
          className={form.input}
          id="confirmacao"
          name="confirmacao"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={!state.ok || undefined}
          aria-describedby={state.ok ? undefined : "confirmacao-erro"}
        />
      </div>
      {!state.ok && (
        <p className={form.error} id="confirmacao-erro" role="alert">
          {state.message}
        </p>
      )}
      <button className={styles.delete} type="submit" disabled={pending}>
        <TrashIcon size={20} aria-hidden="true" />
        Excluir minha conta
      </button>
    </form>
  );
}
