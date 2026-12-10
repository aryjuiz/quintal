import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import database from "infra/database";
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

/** Uma consulta por pedido, mesmo com layout e página chamando o portão. */
const hasAllConsents = cache(
  async (userId: string): Promise<boolean> =>
    (await missingConsents(userId)).length === 0,
);

/** Uma consulta por pedido: a pessoa já escolheu o @? */
const hasUsername = cache(async (userId: string): Promise<boolean> => {
  const result = await database.query({
    text: "SELECT 1 FROM users WHERE id = $1 AND username IS NOT NULL",
    values: [userId],
  });
  return result.rowCount === 1;
});

/**
 * Sessão e consentimentos, sem exigir o @: é o portão da própria tela em que
 * a pessoa escolhe o @ (qualquer outro mandaria para lá em laço).
 */
export async function requireConsentedViewerWithoutUsername(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!(await hasAllConsents(viewer.id))) redirect("/boas-vindas");
  return viewer;
}

/**
 * A pessoa da sessão, com todos os consentimentos da versão atual e o @
 * escolhido; sem sessão vai para /entrar, sem consentimento vai para
 * /boas-vindas e sem @ vai para /boas-vindas/usuario.
 *
 * Toda página, server action e route handler que toca o diário chama esta
 * função. O layout de (app) também chama, mas layouts não rodam de novo na
 * navegação do lado do cliente nem protegem actions e rotas.
 */
export async function requireConsentedViewer(): Promise<Viewer> {
  const viewer = await requireConsentedViewerWithoutUsername();
  if (!(await hasUsername(viewer.id))) redirect("/boas-vindas/usuario");
  return viewer;
}
