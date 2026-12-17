import type { ReactNode } from "react";
import type { Person } from "models/circle";
import { Composer } from "components/composer/Composer";
import styles from "./diary.module.css";

/**
 * O diário vazio mostra o campo de escrever e convida; não pede para seguir
 * ninguém. Os avisos (`children`) ficam logo abaixo do campo.
 */
export function EmptyState({
  members,
  children,
}: {
  members: Person[];
  children?: ReactNode;
}) {
  return (
    <>
      <Composer members={members} />
      {children}
      <p className={styles.emptyText}>
        Escreva o primeiro registro do seu caderno.
      </p>
    </>
  );
}
