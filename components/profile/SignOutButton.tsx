"use client";

import { SignOutIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "lib/auth-client";
import { afterSignOut } from "lib/sign-out";
import styles from "./profile.module.css";

/** Encerra a sessão e volta para a entrada. Sem confirmação: entrar de novo é fácil. Só sai da tela se o servidor confirmar. */
export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setBusy(true);
    setFailed(false);
    let result: { error?: unknown } | null = null;
    try {
      result = await authClient.signOut();
    } catch {
      result = null;
    }
    if (afterSignOut(result) === "leave") {
      router.replace("/entrar");
      router.refresh();
      return;
    }
    // A sessão pode continuar aberta: diga, e deixe tentar de novo.
    setFailed(true);
    setBusy(false);
  }

  return (
    <>
      <button type="button" onClick={handleClick} disabled={busy}>
        Sair
        <SignOutIcon size={18} aria-hidden="true" />
      </button>
      {failed && (
        <p className={styles.signOutError} role="alert">
          Não conseguimos sair. Tente de novo.
        </p>
      )}
    </>
  );
}
