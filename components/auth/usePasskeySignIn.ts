"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { authClient } from "lib/auth-client";

export type PasskeyStatus = "idle" | "waiting" | "failed" | "limited";

const subscribe = () => () => {};
const supportsWebAuthn = () => typeof window.PublicKeyCredential === "function";

/**
 * Entrar com passkey. O botão chama `signIn`; quando o navegador sabe sugerir
 * passkeys no campo de e-mail (autofill condicional), a sugestão fica armada
 * desde a abertura da página e `autofill` vira true.
 *
 * Uma falha nunca bloqueia o e-mail: só devolve `failed` ou `limited` para a
 * tela mostrar um aviso curto.
 */
export function usePasskeySignIn() {
  const router = useRouter();
  // No servidor, supõe que sim: quase todo navegador tem WebAuthn, e o botão
  // some na hidratação onde não houver.
  const supported = useSyncExternalStore(
    subscribe,
    supportsWebAuthn,
    () => true,
  );
  const [autofill, setAutofill] = useState(false);
  const [status, setStatus] = useState<PasskeyStatus>("idle");

  const enter = useCallback(() => {
    router.replace("/diario");
    router.refresh();
  }, [router]);

  useEffect(() => {
    if (!supported) return;
    let active = true;
    (async () => {
      const available =
        await window.PublicKeyCredential.isConditionalMediationAvailable?.();
      if (!active || !available) return;
      setAutofill(true);
      // Fica esperando a pessoa escolher a passkey na sugestão do campo. O
      // botão cancela esta espera ao começar a dele; aí o erro é ignorado.
      const { data } = await authClient.signIn.passkey({ autoFill: true });
      if (active && data) enter();
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, [supported, enter]);

  const signIn = useCallback(async () => {
    setStatus("waiting");
    try {
      const { data, error } = await authClient.signIn.passkey();
      if (data) return enter();
      setStatus(error?.status === 429 ? "limited" : "failed");
    } catch {
      setStatus("failed");
    }
  }, [enter]);

  return { supported, autofill, status, signIn };
}
