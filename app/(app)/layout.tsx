import { DeletionBanner } from "components/account/DeletionBanner";
import { RoutedShell } from "components/shell/RoutedShell";
import { ShelfRail } from "components/shell/ShelfRail";
import { findProfile } from "models/profile";
import { requireConsentedViewer } from "models/session";
import { listShelfDiscs } from "models/shelf";

/** Primeira barreira; cada página e action do diário repete a checagem. */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const viewer = await requireConsentedViewer();
  const [profile, discs] = await Promise.all([
    findProfile(viewer),
    listShelfDiscs(viewer, { limit: 4 }),
  ]);
  return (
    <RoutedShell
      person={{
        id: viewer.id,
        name: profile.name,
        diaryTitle: profile.diaryTitle,
      }}
      rail={<ShelfRail discs={discs} />}
    >
      <DeletionBanner />
      {children}
    </RoutedShell>
  );
}
