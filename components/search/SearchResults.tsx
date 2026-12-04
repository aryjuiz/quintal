"use client";

import { CaretRightIcon, LightbulbIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { SearchResult } from "app/(app)/busca/actions";
import { AudienceBadge } from "components/badge/AudienceBadge";
import moment from "components/moment/moment.module.css";
import { dayKey, DEFAULT_TZ, formatGroupLabel, groupKey } from "lib/dates";
import styles from "./search.module.css";

/** Texto puro (o React escapa). Termina com uma frase calma, sem contagem. */
export function SearchResults({ results }: { results: SearchResult[] }) {
  if (results.length === 0) {
    return (
      <p className={styles.note}>
        Nada por aqui com essa palavra. Maiúsculas e acentos não contam; tente
        uma palavra só.
      </p>
    );
  }
  const todayKey = dayKey(new Date(), DEFAULT_TZ);
  return (
    <>
      <ul className={styles.list}>
        {results.map((result) => {
          const date = new Date(result.occurredAt);
          const key = groupKey(
            date,
            result.occurredPrecision,
            result.occurredTz,
          );
          return (
            <li key={result.id}>
              <article className={moment.moment}>
                <p className={styles.date}>
                  <time dateTime={key}>{formatGroupLabel(key, todayKey)}</time>
                </p>
                {result.kind === "idea" && (
                  <p className={moment.kind}>
                    <LightbulbIcon size={16} aria-hidden="true" />
                    Ideia
                  </p>
                )}
                <p className={moment.body}>{result.body}</p>
                <footer className={moment.meta}>
                  <AudienceBadge />
                  <Link
                    className={styles.open}
                    href={`/diario?dia=${dayKey(date, result.occurredTz)}`}
                  >
                    Ver no diário
                    <CaretRightIcon size={16} aria-hidden="true" />
                  </Link>
                </footer>
              </article>
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>Isso é tudo o que encontramos.</p>
    </>
  );
}
