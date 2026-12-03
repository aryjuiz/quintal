import { requireViewer } from "models/session";

/** Boas-vindas: basta estar com a sessão; os consentimentos vêm aqui. */
export default async function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireViewer();
  return children;
}
