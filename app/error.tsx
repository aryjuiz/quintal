"use client";

import Link from "next/link";
import { SystemPage, systemStyles } from "components/system/SystemPage";

/**
 * Erro inesperado. Nunca mostra `error.message` nem o digest: o que deu
 * errado fica no log do servidor, sem conteúdo de momento, e-mail ou token.
 */
export default function ErrorPage({
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <SystemPage
      title="Algo deu errado."
      text="Não foi culpa sua. Tente de novo; se continuar, volte daqui a pouco."
      actions={
        <>
          <button className={systemStyles.action} type="button" onClick={retry}>
            Tentar de novo
          </button>
          <Link className={systemStyles.quiet} href="/">
            Ir para o início
          </Link>
        </>
      }
    />
  );
}
