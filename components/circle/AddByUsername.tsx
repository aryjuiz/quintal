"use client";

import { useActionState } from "react";
import { addByUsernameAction } from "app/(app)/circulo/actions";
import form from "components/form.module.css";
import styles from "./circle.module.css";

const initialState = { ok: true, username: "" } as const;

/** O campo "Adicionar pelo @": sem aceite, a pessoa entra no círculo na hora. */
export function AddByUsername() {
  const [state, formAction, pending] = useActionState(
    addByUsernameAction,
    initialState,
  );
  return (
    <form className={styles.add} action={formAction}>
      <div className={form.field}>
        <label className={form.label} htmlFor="circulo-username">
          Adicionar pelo @
        </label>
        <div className={styles.addRow}>
          <input
            className={form.input}
            id="circulo-username"
            name="username"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={40}
            defaultValue={state.username}
            aria-describedby={state.ok ? undefined : "circulo-erro"}
            aria-invalid={state.ok ? undefined : true}
            required
          />
          <button className={form.button} type="submit" disabled={pending}>
            Adicionar
          </button>
        </div>
      </div>
      {!state.ok && (
        <p className={form.error} id="circulo-erro" role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
