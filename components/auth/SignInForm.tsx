"use client";

import { FingerprintIcon } from "@phosphor-icons/react/ssr";
import { useRef, useState, type FormEvent } from "react";
import { ForgotPassword } from "components/auth/ForgotPassword";
import { PasswordSignIn } from "components/auth/PasswordSignIn";
import { usePasskeySignIn } from "components/auth/usePasskeySignIn";
import { authClient } from "lib/auth-client";
import styles from "components/form.module.css";
import own from "./sign-in.module.css";

type Status = "idle" | "sending" | "sent" | "limited" | "offline";
type Mode = "link" | "password" | "forgot";

const MESSAGES = {
  sent: "Se esse e-mail tiver acesso, o link chega em instantes. Confira também a caixa de spam.",
  limited:
    "Muitas tentativas em pouco tempo. Espere um minuto e tente de novo.",
  offline:
    "Não conseguimos falar com o Quintal agora. Confira sua conexão e tente de novo.",
  passkey:
    "Não deu para entrar com a passkey. Tente de novo ou receba um link por e-mail.",
} as const;

/**
 * Entra com passkey (acima), com senha ou pelo link mágico (o primeiro acesso
 * e a reserva para aparelho novo, por isso o padrão). A resposta é a mesma para qualquer e-mail, para não
 * contar quem tem conta; só o limite de tentativas tem aviso próprio.
 */
export function SignInForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [mode, setMode] = useState<Mode>("link");
  // O e-mail atravessa os modos: quem digitou não digita de novo.
  const [email, setEmail] = useState("");
  const refocus = useRef(false);
  const passkey = usePasskeySignIn();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
            setEmail("");
            setStatus("idle");
          }}
        >
          Usar outro e-mail
        </button>
      </>
    );
  }

  if (mode === "forgot") {
    return (
      <ForgotPassword
        email={email}
        onEmailChange={setEmail}
        onBack={() => setMode("password")}
      />
    );
  }

  const passkeyBlock = passkey.supported && (
    <div className={own.passkey}>
      <button
        className={own.passkeyButton}
        type="button"
        onClick={passkey.signIn}
        disabled={passkey.status === "waiting"}
      >
        <FingerprintIcon size={22} aria-hidden="true" />
        Entrar com passkey
      </button>
      {(passkey.status === "failed" || passkey.status === "limited") && (
        <p className={styles.error} role="alert">
          {MESSAGES[passkey.status === "failed" ? "passkey" : "limited"]}
        </p>
      )}
      <p className={own.or}>ou use seu e-mail</p>
    </div>
  );

  if (mode === "password") {
    return (
      <div className={styles.form}>
        {passkeyBlock}
        <PasswordSignIn
          email={email}
          onEmailChange={setEmail}
          webauthn={passkey.autofill}
          onForgot={() => setMode("forgot")}
          onUseLink={() => setMode("link")}
        />
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {passkeyBlock}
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
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          // Com autofill condicional, o campo também sugere as passkeys.
          autoComplete={passkey.autofill ? "username webauthn" : "email"}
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
      <button
        className={styles.textButton}
        type="button"
        onClick={() => setMode("password")}
      >
        Entrar com senha
      </button>
    </form>
  );
}
