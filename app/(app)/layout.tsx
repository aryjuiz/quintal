import { DeletionBanner } from "components/account/DeletionBanner";
import { BottomNav } from "components/nav/BottomNav";
import styles from "components/nav/nav.module.css";
import { requireConsentedViewer } from "models/session";

/** Primeira barreira; cada página e action do diário repete a checagem. */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireConsentedViewer();
  return (
    <>
      <div className={styles.withNav}>
        <DeletionBanner />
        {children}
      </div>
      <BottomNav />
    </>
  );
}
