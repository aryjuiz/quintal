"use client";

import { useActionState } from "react";
import { chooseUsernameAction } from "app/(onboarding)/boas-vindas/usuario/actions";
import { changeUsernameAction } from "app/(conta)/conta/actions";
import styles from "components/form.module.css";
import account from "components/account/passkeys.module.css";

type State = { ok: boolean; message?: string; username?: string };
const initialState: State = { ok: true };

/**
 * O campo do @. Na boas-vindas ("choose") a ação leva ao diário; em Sua conta
 * ("change") fica na página e avisa que guardou.
 */
export function UsernameForm({
  action,
  submitLabel,
  hint,
  current,
}: {
  action: "choose" | "change";
  submitLabel: string;
  hint: string;
  current?: string;
}) {
  const [state, formAction, pending] = useActionState(
    action === "choose" ? chooseUsernameAction : changeUsernameAction,
    initialState,
  );
  const value = state.username ?? current ?? "";

  return (
    <form className={styles.form} action={formAction}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="username">
          Nome de usuário
        </label>
        <input
          className={styles.input}
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={21}
          defaultValue={value}
          aria-describedby="username-dica"
          required
        />
        <p className={account.created} id="username-dica">
          {hint}
        </p>
      </div>
      {state.message && (
        <p
          className={state.ok ? account.created : styles.error}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button className={styles.button} type="submit" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}
