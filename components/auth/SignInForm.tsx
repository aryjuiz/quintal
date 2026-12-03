"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import styles from "components/form.module.css";

type Status = "idle" | "sending" | "sent" | "limited" | "offline";

const MESSAGES = {
  sent: "Se esse e-mail tiver acesso, o link chega em instantes. Confira também a caixa de spam.",
  limited:
    "Muitas tentativas em pouco tempo. Espere um minuto e tente de novo.",
  offline:
    "Não conseguimos falar com o Quintal agora. Confira sua conexão e tente de novo.",
} as const;

/**
 * Pede o link mágico. A resposta é a mesma para qualquer e-mail, para não
 * contar quem tem conta; só o limite de tentativas tem aviso próprio.
 */
export function SignInForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setStatus("sending");
    try {
      const { error } = await authClient.signIn.magicLink({
        email,
        callbackURL: "/diario",
        errorCallbackURL: "/entrar?erro=link-invalido",
      });
      setStatus(error?.status === 429 ? "limited" : "sent");
    } catch {
      setStatus("offline");
    }
  }

  if (status === "sent") {
    return (
      <p className={styles.notice} role="status">
        {MESSAGES.sent}
      </p>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="email">
          Seu e-mail
        </label>
        <input
          className={styles.input}
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
        />
      </div>
      {(status === "limited" || status === "offline") && (
        <p className={styles.error} role="alert">
          {MESSAGES[status]}
        </p>
      )}
      <button
        className={styles.button}
        type="submit"
        disabled={status === "sending"}
      >
        Enviar link de entrada
      </button>
    </form>
  );
}
