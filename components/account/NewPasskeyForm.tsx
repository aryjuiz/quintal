"use client";

import { PlusIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { authClient } from "lib/auth-client";
import { PASSKEY_NAME_MAX, suggestPasskeyName } from "lib/passkey-name";
import form from "components/form.module.css";
import styles from "./passkeys.module.css";

type Status = "idle" | "creating" | "created" | Failure;
type Failure = "stale" | "exists" | "canceled" | "limited" | "failed";

const MESSAGES: Record<Failure, string> = {
  stale:
    "Por segurança, criar uma passkey pede uma entrada recente. Saia e entre de novo pelo link do e-mail.",
  exists: "Este aparelho já tem uma passkey do Quintal.",
  canceled: "A passkey não foi criada.",
  limited:
    "Muitas tentativas em pouco tempo. Espere um minuto e tente de novo.",
  failed: "Não deu para criar a passkey. Tente de novo.",
};

function failureOf(error: { status: number; code?: string }): Failure {
  if (error.status === 403) return "stale";
  if (error.status === 429) return "limited";
  if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
    return "exists";
  }
  if (error.code === "ERROR_CEREMONY_ABORTED") return "canceled";
  return "failed";
}

const subscribe = () => () => {};

/** Cria uma passkey neste aparelho, com o nome que ele sugere. */
export function NewPasskeyForm() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const supported = useSyncExternalStore(
    subscribe,
    () => typeof window.PublicKeyCredential === "function",
    () => true,
  );
  // O nome sugerido só existe no navegador; no servidor o campo nasce vazio.
  const suggestion = useSyncExternalStore(
    subscribe,
    () => suggestPasskeyName(navigator.userAgent),
    () => "",
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("nome") ?? "");
    setStatus("creating");
    try {
      const { error } = await authClient.passkey.addPasskey({ name });
      if (error) return setStatus(failureOf(error));
      setStatus("created");
      router.refresh();
    } catch {
      setStatus("failed");
    }
  }

  if (!supported) {
    return (
      <p className={styles.empty}>
        Este navegador não cria passkeys. Você continua entrando pelo link do
        e-mail.
      </p>
    );
  }

  return (
    <form className={form.form} onSubmit={handleSubmit}>
      <div className={form.field}>
        <label className={form.label} htmlFor="passkey-nome">
          Nome da passkey
        </label>
        <input
          className={form.input}
          id="passkey-nome"
          name="nome"
          type="text"
          // `key` faz o campo receber a sugestão quando ela chega do navegador.
          key={suggestion}
          defaultValue={suggestion}
          maxLength={PASSKEY_NAME_MAX}
          autoComplete="off"
        />
      </div>
      {status in MESSAGES && (
        <p className={form.error} role="alert">
          {MESSAGES[status as Failure]}
        </p>
      )}
      {status === "created" && (
        <p className={styles.created} role="status">
          Passkey criada. Na próxima vez, é só tocar em Entrar com passkey.
        </p>
      )}
      <button
        className={styles.create}
        type="submit"
        disabled={status === "creating"}
      >
        <PlusIcon size={20} aria-hidden="true" />
        Criar passkey
      </button>
    </form>
  );
}
