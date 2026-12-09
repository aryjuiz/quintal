"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import { PASSWORD_MAX, PASSWORD_MIN } from "lib/password-rules";
import { passwordErrorMessage, PASSWORD_OFFLINE } from "lib/password-messages";
import styles from "components/form.module.css";
import own from "./password.module.css";

/**
 * Escolhe a senha nova com o token do e-mail. Depois dela, todos os aparelhos
 * saem da conta (inclusive este): a pessoa entra de novo com a senha nova.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(
      new FormData(event.currentTarget).get("newPassword") ?? "",
    );
    setStatus("saving");
    setError(null);
    try {
      const result = await authClient.resetPassword({ newPassword, token });
      if (result.error) {
        setError(passwordErrorMessage(result.error));
        setStatus("idle");
        return;
      }
      setStatus("saved");
    } catch {
      setError(PASSWORD_OFFLINE);
      setStatus("idle");
    }
  }

  if (status === "saved") {
    return (
      <>
        <p className={styles.notice} role="status">
          Senha nova guardada. Por segurança, todos os aparelhos saíram da
          conta.
        </p>
        <Link className={own.linkButton} href="/entrar">
          Entrar
        </Link>
      </>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="newPassword">
          Senha nova
        </label>
        <input
          className={styles.input}
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          aria-describedby={
            error ? "senha-nova-dica senha-nova-erro" : "senha-nova-dica"
          }
          aria-invalid={error ? true : undefined}
        />
        <p className={own.hint} id="senha-nova-dica">
          Pelo menos {PASSWORD_MIN} caracteres. Uma frase curta funciona bem.
        </p>
      </div>
      {error && (
        <p className={styles.error} id="senha-nova-erro" role="alert">
          {error}
        </p>
      )}
      <button
        className={styles.button}
        type="submit"
        disabled={status === "saving"}
      >
        {status === "saving" ? "Guardando…" : "Guardar senha nova"}
      </button>
    </form>
  );
}
