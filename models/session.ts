import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "lib/auth";
import { missingConsents } from "models/consent";

/** Quem está olhando. */
export type Viewer = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "member";
};

/**
 * A pessoa da sessão deste pedido, ou null. O Better Auth lê o cookie (o nome
 * muda em produção: nunca o leia direto). Uma consulta por pedido.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, email, name, role } = session.user;
  return { id, email, name, role: role === "admin" ? "admin" : "member" };
});

/** A pessoa da sessão; sem sessão, manda para /entrar. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/entrar");
  return viewer;
}

/**
 * A pessoa da sessão, com todos os consentimentos da versão atual; sem
 * sessão vai para /entrar, sem consentimento vai para /boas-vindas.
 *
 * Toda página, server action e route handler que toca o diário chama esta
 * função. O layout de (app) também chama, mas layouts não rodam de novo na
 * navegação do lado do cliente nem protegem actions e rotas.
 */
export async function requireConsentedViewer(): Promise<Viewer> {
  const viewer = await requireViewer();
  if ((await missingConsents(viewer.id)).length > 0) redirect("/boas-vindas");
  return viewer;
}
