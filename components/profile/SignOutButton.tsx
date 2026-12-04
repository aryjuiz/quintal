"use client";

import { SignOutIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "lib/auth-client";

/** Encerra a sessão e volta para a entrada. Sem confirmação: entrar de novo é fácil. */
export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      await authClient.signOut();
    } finally {
      // Mesmo se a rede falhar, o middleware de /entrar decide o que mostrar.
      router.replace("/entrar");
      router.refresh();
    }
  }

  return (
    <button type="button" onClick={handleClick} disabled={busy}>
      Sair
      <SignOutIcon size={18} aria-hidden="true" />
    </button>
  );
}
