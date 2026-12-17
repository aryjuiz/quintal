import { comodoFromSlug, type Comodo } from "lib/comodo";

/** Onde a pessoa está: marca o item do menu e o da barra de baixo. */
export type NavPlace = "inicio" | "explorar" | "escrever" | "eu" | Comodo;

/** O lugar de um endereço do app; fora do menu (como /conta), nenhum. */
export function navPlaceFor(pathname: string): NavPlace | null {
  if (pathname === "/diario/novo") return "escrever";
  if (pathname === "/diario" || pathname.startsWith("/diario/")) {
    return "inicio";
  }
  if (pathname === "/busca" || pathname.startsWith("/busca/")) {
    return "explorar";
  }
  if (pathname === "/eu" || pathname.startsWith("/eu/")) return "eu";
  if (pathname === "/circulo") return "eu";
  const room = /^\/comodos\/([^/]+)/.exec(pathname);
  return room ? comodoFromSlug(room[1]) : null;
}

/** Se o lugar é um Cômodo; a barra de baixo junta todos em "Cômodos". */
export function isComodo(place: NavPlace | null): place is Comodo {
  return (
    place === "livro" ||
    place === "filme" ||
    place === "disco" ||
    place === "foto"
  );
}
