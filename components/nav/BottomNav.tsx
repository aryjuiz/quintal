import {
  BooksIcon,
  CompassIcon,
  HouseIcon,
  PlusIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { COMODOS } from "lib/comodo";
import { isComodo, type NavPlace } from "lib/nav";
import styles from "./nav.module.css";

/**
 * A barra de baixo do celular: Início, Explorar, Escrever (no centro, na zona
 * do polegar), Cômodos e Eu. A busca fica dentro de Explorar.
 */
export function BottomNav({ current }: { current: NavPlace | null }) {
  const at = (place: boolean) => (place ? "page" : undefined);
  return (
    <nav className={styles.nav} aria-label="Navegação">
      <Link href="/diario" aria-current={at(current === "inicio")}>
        <HouseIcon size={22} aria-hidden="true" />
        Início
      </Link>
      <Link href="/busca" aria-current={at(current === "explorar")}>
        <CompassIcon size={22} aria-hidden="true" />
        Explorar
      </Link>
      <Link
        className={styles.write}
        href="/diario/novo"
        aria-label="Escrever"
        aria-current={at(current === "escrever")}
      >
        <span className={styles.bubble}>
          <PlusIcon size={22} weight="bold" aria-hidden="true" />
        </span>
      </Link>
      <Link
        href={`/comodos/${COMODOS.disco.slug}`}
        aria-current={at(isComodo(current))}
      >
        {/* Pulsa uma vez quando uma capa entra na estante (ShelfArrival). */}
        <span className={styles.icon} data-comodos-icon="">
          <BooksIcon size={22} aria-hidden="true" />
        </span>
        Cômodos
      </Link>
      <Link href="/eu" aria-current={at(current === "eu")}>
        <UserCircleIcon size={22} aria-hidden="true" />
        Eu
      </Link>
    </nav>
  );
}
