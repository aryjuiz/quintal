import { redirect } from "next/navigation";
import { missingConsents } from "models/consent";
import { requireViewer } from "models/session";

/** O diário só abre com sessão e com todos os consentimentos da versão atual. */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const viewer = await requireViewer();
  if ((await missingConsents(viewer.id)).length > 0) redirect("/boas-vindas");
  return children;
}
