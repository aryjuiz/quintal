import { DeletionBanner } from "components/account/DeletionBanner";
import { requireViewer } from "models/session";

/**
 * Conta: basta a sessão. Exportar e excluir os próprios dados são direitos que
 * valem mesmo para quem retirou um consentimento, então esta área não passa
 * pelo portão dos consentimentos.
 */
export default async function ContaLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireViewer();
  return (
    <>
      <DeletionBanner />
      {children}
    </>
  );
}
