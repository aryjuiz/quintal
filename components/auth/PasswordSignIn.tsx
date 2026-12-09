"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import { passwordErrorMessage, PASSWORD_OFFLINE } from "lib/password-messages";
import styles from "components/form.module.css";

type Props = {
  email: string;
  onEmailChange: (email: string) => void;
  /** Mostra o campo também como sugestão de passkey (autofill condicional). */
  webauthn: boolean;
  onForgot: () => void;
  onUseLink: () => void;
};

/** E-mail e senha, com os atalhos para o esqueci e para o link. */
export function PasswordSignIn({
  email,
  onEmailChange,
  webauthn,
  onForgot,
  onUseLink,
}: Props) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(
      new FormData(event.currentTarget).get("password") ?? "",
    );
    setSending(true);
    setError(null);
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(passwordErrorMessage(result.error));
        setSending(false);
        return;
      }
      router.replace("/diario");
      router.refresh();
    } catch {
      setError(PASSWORD_OFFLINE);
      setSending(false);
    }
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
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          autoComplete={webauthn ? "username webauthn" : "username"}
          inputMode="email"
          required
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="password">
          Sua senha
        </label>
        <input
          className={styles.input}
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          // Focar a senha ao trocar de modo: o e-mail já costuma estar ali.
          autoFocus={email !== ""}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "password-erro" : undefined}
        />
      </div>
      {error && (
        <p className={styles.error} id="password-erro" role="alert">
          {error}
        </p>
      )}
      <button className={styles.button} type="submit" disabled={sending}>
        {sending ? "Entrando…" : "Entrar"}
      </button>
      <button className={styles.textButton} type="button" onClick={onForgot}>
        Esqueci a senha
      </button>
      <button className={styles.textButton} type="button" onClick={onUseLink}>
        Receber um link por e-mail
      </button>
    </form>
  );
}
