import type { Metadata } from "next";
import Link from "next/link";
import { SystemPage, systemStyles } from "components/system/SystemPage";
import { getViewer } from "models/session";

export const metadata: Metadata = { title: "Não encontramos isso · Quintal" };

/**
 * A mesma página para tudo o que dá 404: o que não existe e o que a pessoa
 * não pode ver. A cópia não distingue um do outro.
 */
export default async function NotFound() {
  const signedIn = (await getViewer()) !== null;
  return (
    <SystemPage
      title="Não encontramos isso."
      text="Pode ser que o endereço esteja errado ou que a página não esteja mais aqui."
      actions={
        <Link
          className={systemStyles.action}
          href={signedIn ? "/diario" : "/entrar"}
        >
          {signedIn ? "Voltar ao diário" : "Entrar"}
        </Link>
      }
    />
  );
}
