"use client";

import { KeyIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import { passwordErrorMessage, PASSWORD_OFFLINE } from "lib/password-messages";
import { PASSWORD_MAX, PASSWORD_MIN } from "lib/password-rules";
import form from "components/form.module.css";
import hint from "components/auth/password.module.css";
import styles from "./passkeys.module.css";

type Result = { error?: { status?: number; code?: string } | null };

/** Cria a primeira senha pela rota de /conta (pede sessão recente). */
async function createPassword(newPassword: string): Promise<Result> {
  const response = await fetch("/api/v1/me/password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ newPassword }),
  });
  if (response.ok) return {};
  const body = (await response.json().catch(() => ({}))) as { code?: string };
  return { error: { status: response.status, code: body.code } };
}

const DONE = {
  create: "Senha criada. Agora você também entra com e-mail e senha em Entrar.",
  change: "Senha trocada. Os outros aparelhos saíram da conta.",
};

/**
 * Sem senha, cria a primeira; com senha, troca pedindo a atual. Trocar
 * sempre encerra as outras sessões (o servidor garante).
 */
export function PasswordForm({
  email,
  hasPassword,
}: {
  email: string;
  hasPassword: boolean;
}) {
  const router = useRouter();
  const mode = hasPassword ? "change" : "create";
  const [saving, setSaving] = useState(false);
  // A mensagem fica com o modo da hora: depois de criar, a página recarrega
  // já no modo de troca.
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    const newPassword = String(data.get("newPassword") ?? "");
    setSaving(true);
    setError(null);
    setDone(null);
    try {
      const result: Result =
        mode === "create"
          ? await createPassword(newPassword)
          : await authClient.changePassword({
              currentPassword: String(data.get("currentPassword") ?? ""),
              newPassword,
              revokeOtherSessions: true,
            });
      if (result.error) {
        setError(passwordErrorMessage(result.error));
        return;
      }
      formElement.reset();
      setDone(DONE[mode]);
      router.refresh();
    } catch {
      setError(PASSWORD_OFFLINE);
    } finally {
      setSaving(false);
    }
  }

  const describedBy = error ? "senha-dica senha-erro" : "senha-dica";

  return (
    <form className={form.form} onSubmit={handleSubmit}>
      {/* Para o gerenciador de senhas guardar a senha com o e-mail certo. */}
      <input
        type="email"
        name="username"
        autoComplete="username"
        value={email}
        readOnly
        hidden
      />
      {mode === "change" && (
        <div className={form.field}>
          <label className={form.label} htmlFor="currentPassword">
            Senha atual
          </label>
          <input
            className={form.input}
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            maxLength={PASSWORD_MAX}
            required
          />
        </div>
      )}
      <div className={form.field}>
        <label className={form.label} htmlFor="newPassword">
          {mode === "change" ? "Senha nova" : "Sua senha"}
        </label>
        <input
          className={form.input}
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
        />
        <p className={hint.hint} id="senha-dica">
          Pelo menos {PASSWORD_MIN} caracteres. Uma frase curta funciona bem.
        </p>
      </div>
      {error && (
        <p className={form.error} id="senha-erro" role="alert">
          {error}
        </p>
      )}
      {done && (
        <p className={styles.created} role="status">
          {done}
        </p>
      )}
      <button className={styles.create} type="submit" disabled={saving}>
        <KeyIcon size={20} aria-hidden="true" />
        {mode === "change" ? "Trocar senha" : "Criar senha"}
      </button>
    </form>
  );
}
