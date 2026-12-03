import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "lib/auth";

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
