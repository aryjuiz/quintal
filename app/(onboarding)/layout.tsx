import { DeletionBanner } from "components/account/DeletionBanner";
import { requireViewer } from "models/session";

/**
 * Boas-vindas: basta estar com a sessão; os consentimentos vêm aqui. Quem
 * tem exclusão marcada e ainda não consentiu também vê o aviso para cancelar.
 */
export default async function OnboardingLayout({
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
