import type { ReactNode } from "react";
import { Wordmark } from "components/brand/Wordmark";
import { BottomNav } from "components/nav/BottomNav";
import type { NavPlace } from "lib/nav";
import { SideMenu, type ShellPerson } from "./SideMenu";
import styles from "./shell.module.css";

/**
 * A casca do app: menu, folha e estante lado a lado a partir de 1100 px;
 * menu de ícones e folha de 760 a 1099 px; no celular, a folha com a marca
 * em cima e a barra de baixo.
 */
export function AppShell({
  children,
  current,
  rail,
  person,
}: {
  children: ReactNode;
  current: NavPlace | null;
  rail: ReactNode;
  person: ShellPerson;
}) {
  return (
    <>
      <div className={styles.shell}>
        <SideMenu current={current} person={person} />
        <div className={styles.sheet}>
          <div className={styles.phoneTop}>
            <Wordmark />
          </div>
          {children}
        </div>
        <aside className={styles.rail} aria-label="Sua estante">
          {rail}
        </aside>
      </div>
      <BottomNav current={current} />
    </>
  );
}
