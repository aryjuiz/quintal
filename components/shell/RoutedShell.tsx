"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { navPlaceFor } from "lib/nav";
import { AppShell } from "./AppShell";
import type { ShellPerson } from "./SideMenu";

/** A casca com o lugar atual tirado do endereço (o layout não o conhece). */
export function RoutedShell({
  children,
  rail,
  person,
}: {
  children: ReactNode;
  rail: ReactNode;
  person: ShellPerson;
}) {
  return (
    <AppShell current={navPlaceFor(usePathname())} rail={rail} person={person}>
      {children}
    </AppShell>
  );
}
