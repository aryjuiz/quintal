"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useActionState, useState } from "react";
import { searchAction, type SearchState } from "app/(app)/busca/actions";
import form from "components/form.module.css";
import { SearchResults } from "./SearchResults";
import styles from "./search.module.css";

/** Formulário e resultados juntos; a URL não muda e o termo fica no campo. */
export function SearchForm() {
  const [state, formAction, pending] = useActionState<
    SearchState | null,
    FormData
  >(searchAction, null);
  const [term, setTerm] = useState("");

  return (
    <>
      <form className={styles.form} action={formAction} role="search">
        <label className={form.label} htmlFor="q">
          Buscar nos meus momentos
        </label>
        <div className={styles.row}>
          <input
            className={`${form.input} ${styles.input}`}
            id="q"
            name="q"
            type="search"
            autoComplete="off"
            maxLength={200}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <button className={form.button} type="submit" disabled={pending}>
            <MagnifyingGlassIcon size={20} aria-hidden="true" />
            <span className={styles.buttonText}>Buscar</span>
          </button>
        </div>
      </form>
      <div aria-live="polite">
        {state && !state.ok && (
          <p className={form.error} role="alert">
            {state.message}
          </p>
        )}
        {state?.ok && <SearchResults results={state.results} />}
        {state === null && (
          <p className={styles.note}>
            Procure uma palavra de qualquer momento seu. Só você vê o que
            aparece aqui.
          </p>
        )}
      </div>
    </>
  );
}
