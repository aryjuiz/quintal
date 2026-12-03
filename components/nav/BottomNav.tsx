"use client";

import {
  BookOpenIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./nav.module.css";

type Item = "diario" | "busca" | "escrever" | "eu";

function activeItem(pathname: string): Item | null {
  if (pathname === "/diario/novo") return "escrever";
  if (pathname === "/diario" || pathname.startsWith("/diario/")) {
    return "diario";
  }
  if (pathname.startsWith("/busca")) return "busca";
  if (pathname.startsWith("/eu")) return "eu";
  return null;
}

/** Barra da M1: Diário, Busca, Escrever (no centro, na zona do polegar) e Eu. */
export function BottomNav() {
  const active = activeItem(usePathname());
  const current = (item: Item) => (active === item ? "page" : undefined);
  return (
    <nav className={styles.nav} aria-label="Principal">
      <Link href="/diario" aria-current={current("diario")}>
        <BookOpenIcon size={22} aria-hidden="true" />
        Diário
      </Link>
      <Link href="/busca" aria-current={current("busca")}>
        <MagnifyingGlassIcon size={22} aria-hidden="true" />
        Busca
      </Link>
      <Link
        className={styles.write}
        href="/diario/novo"
        aria-current={current("escrever")}
      >
        <span className={styles.bubble}>
          <PlusIcon size={22} weight="bold" aria-hidden="true" />
        </span>
        Escrever
      </Link>
      <Link href="/eu" aria-current={current("eu")}>
        <UserCircleIcon size={22} aria-hidden="true" />
        Eu
      </Link>
    </nav>
  );
}
