export type Comodo = "livro" | "filme" | "disco" | "foto";

export type ComodoInfo = {
  slug: "biblioteca" | "locadora" | "discoteca" | "varal";
  room: string;
  color: string;
  destination: (shelf?: string) => string;
};

export const COMODOS: Record<Comodo, ComodoInfo> = {
  livro: {
    slug: "biblioteca",
    room: "Biblioteca",
    color: "var(--comodo-livro)",
    destination: (shelf) => destino("Na", "Biblioteca", shelf),
  },
  filme: {
    slug: "locadora",
    room: "Locadora",
    color: "var(--comodo-filme)",
    destination: (shelf) => destino("Na", "Locadora", shelf),
  },
  disco: {
    slug: "discoteca",
    room: "Discoteca",
    color: "var(--comodo-disco)",
    destination: (shelf) => destino("Na", "Discoteca", shelf),
  },
  foto: {
    slug: "varal",
    room: "Varal",
    color: "var(--comodo-foto)",
    destination: (shelf) => destino("No", "Varal", shelf),
  },
};

export function comodoFromSlug(slug: string): Comodo | null {
  const found = (Object.keys(COMODOS) as Comodo[]).find(
    (comodo) => COMODOS[comodo].slug === slug,
  );
  return found ?? null;
}

/** O endereço da página do Cômodo. */
export function comodoHref(comodo: Comodo): string {
  return `/comodos/${COMODOS[comodo].slug}`;
}

function destino(artigo: "Na" | "No", room: string, shelf?: string): string {
  return shelf ? `${artigo} ${room}, em ${shelf}` : `${artigo} ${room}`;
}
