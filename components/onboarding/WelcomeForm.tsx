"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  acceptConsentsAction,
  type WelcomeState,
} from "app/(onboarding)/boas-vindas/actions";
import styles from "components/form.module.css";
import type { ConsentKind } from "models/consent";
import welcome from "./welcome.module.css";

const initialState: WelcomeState = { ok: true };

/** Nome e três consentimentos separados, nenhum pré-marcado. */
export function WelcomeForm({ defaultName }: { defaultName: string }) {
  const [state, formAction, pending] = useActionState(
    acceptConsentsAction,
    initialState,
  );

  const isChecked = (kind: ConsentKind) =>
    state.checked?.includes(kind) ?? false;

  return (
    <form className={styles.form} action={formAction}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="name">
          Como você quer ser chamado?
        </label>
        <input
          className={styles.input}
          id="name"
          name="name"
          type="text"
          autoComplete="nickname"
          maxLength={60}
          defaultValue={state.name ?? defaultName}
          required
        />
      </div>

      <fieldset className={styles.checks}>
        <legend className={welcome.legend}>Para usar o Quintal</legend>
        <label className={styles.check}>
          <input
            type="checkbox"
            name="age_18"
            defaultChecked={isChecked("age_18")}
          />
          <span>Tenho 18 anos ou mais.</span>
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            name="terms"
            defaultChecked={isChecked("terms")}
          />
          <span>
            Li e aceito os{" "}
            <Link href="/termos" target="_blank">
              Termos de uso
            </Link>
            .
          </span>
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            name="sensitive_data"
            defaultChecked={isChecked("sensitive_data")}
          />
          <span>
            Autorizo o Quintal a guardar o que eu escrever aqui, que pode
            incluir dados sensíveis sobre mim (como saúde, crenças ou vida
            íntima), só para mostrar a mim e a quem eu escolher. Posso retirar
            essa autorização quando quiser.{" "}
            <Link href="/privacidade" target="_blank">
              Política de privacidade
            </Link>
          </span>
        </label>
      </fieldset>

      {state.message && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}

      <button className={styles.button} type="submit" disabled={pending}>
        Começar meu diário
      </button>
    </form>
  );
}
