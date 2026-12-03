"use client";

import type { SearchResult } from "app/(app)/busca/actions";
import moment from "components/moment/moment.module.css";
import { dayKey, DEFAULT_TZ, formatGroupLabel, groupKey } from "lib/dates";
import styles from "./search.module.css";

/** Texto puro (o React escapa). Termina com uma frase calma, sem contagem. */
export function SearchResults({ results }: { results: SearchResult[] }) {
  if (results.length === 0) {
    return <p className={styles.note}>Nada encontrado.</p>;
  }
  const todayKey = dayKey(new Date(), DEFAULT_TZ);
  return (
    <>
      <ul className={styles.list}>
        {results.map((result) => {
          const key = groupKey(
            new Date(result.occurredAt),
            result.occurredPrecision,
            result.occurredTz,
          );
          return (
            <li key={result.id}>
              <article className={moment.moment}>
                <p className={styles.date}>
                  <time dateTime={key}>{formatGroupLabel(key, todayKey)}</time>
                </p>
                <p className={moment.body}>{result.body}</p>
              </article>
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>Isso é tudo o que encontramos.</p>
    </>
  );
}
