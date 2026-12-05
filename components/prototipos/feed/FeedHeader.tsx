import Link from "next/link";
import type { EntryAuthor } from "components/entry/Entry";
import styles from "./feed.module.css";

export type FeedFilter = "tudo" | "meu" | "amigos" | "grupos";

const FILTERS: { value: FeedFilter; label: string }[] = [
  { value: "tudo", label: "Tudo" },
  { value: "meu", label: "Só meu" },
  { value: "amigos", label: "Amigos" },
  { value: "grupos", label: "Grupos" },
];

const KIND: Record<Exclude<FeedFilter, "tudo">, EntryAuthor["kind"]> = {
  meu: "own",
  amigos: "friend",
  grupos: "group",
};

/** O filtro do endereço (`?mostrar=`); qualquer outra coisa é "Tudo". */
export function feedFilterFrom(value: string | undefined): FeedFilter {
  return FILTERS.some((f) => f.value === value)
    ? (value as FeedFilter)
    : "tudo";
}

/** Se um registro de tal autor entra no filtro. */
export function showsAuthor(filter: FeedFilter, author: EntryAuthor): boolean {
  return filter === "tudo" || KIND[filter] === author.kind;
}

/**
 * O topo da folha: o título, uma frase curta e os filtros Tudo, Só meu,
 * Amigos e Grupos. O filtro atual leva `aria-current`.
 */
export function FeedHeader({
  path,
  filter,
}: {
  path: string;
  filter: FeedFilter;
}) {
  return (
    <header className={styles.top}>
      <h1 className={styles.title}>Meu diário</h1>
      <p className={styles.tagline}>
        O que é seu fica na margem. O que chega de amigos e grupos entra como
        bilhete.
      </p>
      <nav className={styles.filters} aria-label="Mostrar">
        {FILTERS.map(({ value, label }) => (
          <Link
            key={value}
            href={value === "tudo" ? path : `${path}?mostrar=${value}`}
            aria-current={value === filter ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
