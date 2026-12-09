"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import { PASSWORD_LIMITED, PASSWORD_OFFLINE } from "lib/password-messages";
import styles from "components/form.module.css";

type Props = {
  email: string;
  onEmailChange: (email: string) => void;
  onBack: () => void;
};

const SENT =
  "Se esse e-mail tiver conta, o link para escolher uma senha nova chega em instantes. Ele vale por 1 hora.";

/**
 * Pede o link de senha nova. A resposta é a mesma para qualquer e-mail, para
 * não contar quem tem conta; só o limite de tentativas tem aviso próprio.
 */
export function ForgotPassword({ email, onEmailChange, onBack }: Props) {
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "limited" | "offline"
  >("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    try {
      const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: "/entrar/nova-senha",
      });
      setStatus(error?.status === 429 ? "limited" : "sent");
    } catch {
      setStatus("offline");
    }
  }

  if (status === "sent") {
    return (
      <>
        <p className={styles.notice} role="status">
          {SENT}
        </p>
        <button className={styles.textButton} type="button" onClick={onBack}>
          Voltar para entrar
        </button>
      </>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <p className={styles.notice}>
        Mandamos um link para você escolher uma senha nova.
      </p>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="email">
          Seu e-mail
        </label>
        <input
          className={styles.input}
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          autoComplete="email"
          inputMode="email"
          autoFocus
          required
        />
      </div>
      {(status === "limited" || status === "offline") && (
        <p className={styles.error} role="alert">
          {status === "limited" ? PASSWORD_LIMITED : PASSWORD_OFFLINE}
        </p>
      )}
      <button
        className={styles.button}
        type="submit"
        disabled={status === "sending"}
      >
        {status === "sending" ? "Enviando…" : "Enviar link para senha nova"}
      </button>
      <button className={styles.textButton} type="button" onClick={onBack}>
        Voltar
      </button>
    </form>
  );
}
