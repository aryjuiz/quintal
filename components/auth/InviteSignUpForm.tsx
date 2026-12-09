"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import { passwordErrorMessage, PASSWORD_OFFLINE } from "lib/password-messages";
import { PASSWORD_MAX, PASSWORD_MIN } from "lib/password-rules";
import styles from "components/form.module.css";
import own from "./password.module.css";

const BY_CODE: Record<string, string> = {
  INVITE_INVALID: "Este convite não vale mais. Peça um link novo.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Este e-mail já tem conta no Quintal. Use outro ou entre por Entrar.",
};

/**
 * Cria a conta com o convite: e-mail e senha (as mesmas regras de /conta) e
 * já entra. O nome vem depois, nas boas-vindas.
 */
export function InviteSignUpForm({ token }: { token: string }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    try {
      const result = await authClient.signUp.email({
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
        name: "",
        // Campo nosso: o gancho do servidor confere e gasta o convite.
        ...({ inviteToken: token } as object),
      });
      if (result.error) {
        const code = result.error.code ?? "";
        setError(BY_CODE[code] ?? passwordErrorMessage(result.error));
        setSending(false);
        return;
      }
      router.replace("/boas-vindas");
      router.refresh();
    } catch {
      setError(PASSWORD_OFFLINE);
      setSending(false);
    }
  }

  const describedBy = error ? "cadastro-dica cadastro-erro" : "cadastro-dica";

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
          autoComplete="username"
          inputMode="email"
          required
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="password">
          Escolha uma senha
        </label>
        <input
          className={styles.input}
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
        />
        <p className={own.hint} id="cadastro-dica">
          Pelo menos {PASSWORD_MIN} caracteres. Uma frase curta funciona bem.
        </p>
      </div>
      {error && (
        <p className={styles.error} id="cadastro-erro" role="alert">
          {error}
        </p>
      )}
      <button className={styles.button} type="submit" disabled={sending}>
        {sending ? "Criando…" : "Criar minha conta"}
      </button>
    </form>
  );
}
