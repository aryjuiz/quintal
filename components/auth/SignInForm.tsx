"use client";

import { useRef, useState, type FormEvent } from "react";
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
  const refocus = useRef(false);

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
      <>
        <p className={styles.notice} role="status">
          {MESSAGES.sent}
        </p>
        <button
          className={styles.textButton}
          type="button"
          onClick={() => {
            refocus.current = true;
            setStatus("idle");
          }}
        >
          Usar outro e-mail
        </button>
      </>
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
          ref={(field) => {
            // Voltou de "Usar outro e-mail": o foco volta para o campo, na hora.
            if (field && refocus.current) {
              refocus.current = false;
              field.focus();
            }
          }}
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
        {status === "sending" ? "Enviando…" : "Enviar link de entrada"}
      </button>
    </form>
  );
}
