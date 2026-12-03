import { requireConsentedViewer } from "models/session";

/** Primeira barreira; cada página e action do diário repete a checagem. */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireConsentedViewer();
  return children;
}
