"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import {
  DEFAULT_PLACE_PRECISION,
  PLACE_PRECISIONS,
  PRECISION_LABELS,
  type Place,
  type PlacePrecision,
} from "lib/place";
import styles from "./place.module.css";

const WAIT_MS = 300;
const MAX_RESULTS = 8;
const OFFLINE = "Não deu para buscar agora. Tente de novo daqui a pouco.";
const HINTS: Record<PlacePrecision, string> = {
  city: "Nome da cidade",
  district: "Nome do bairro",
  point: "Nome do lugar",
};

type Search =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; results: Place[] }
  | { status: "error"; message: string };

/** A segunda linha de um resultado: o que o nome sozinho não diz. */
function detail(place: Place): string {
  const parts =
    place.precision === "point"
      ? [place.district, place.city, place.state]
      : [place.precision === "district" ? place.city : null, place.state];
  return parts
    .filter(
      (part, i) => part && part !== place.name && parts.indexOf(part) === i,
    )
    .join(", ");
}

/**
 * Precisão, busca e resultados. A pessoa escolhe quanto o lugar revela antes
 * de buscar; trocar a precisão repete a busca. Espera de 300 ms depois da
 * última tecla (Enter busca na hora). O termo vai no corpo de um POST, nunca na
 * URL; cada busca nova cancela a anterior. Nada vem do aparelho: o lugar é
 * sempre escrito à mão.
 */
export function PlaceSearch({
  inputRef,
  initialPrecision = DEFAULT_PLACE_PRECISION,
  onChoose,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  initialPrecision?: PlacePrecision;
  onChoose: (place: Place) => void;
}) {
  const [precision, setPrecision] = useState(initialPrecision);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<AbortController | null>(null);
  const name = useId();

  function stop() {
    window.clearTimeout(timer.current);
    pending.current?.abort();
  }

  useEffect(() => stop, []);

  async function run(term: string, chosen: PlacePrecision) {
    stop();
    const controller = new AbortController();
    pending.current = controller;
    setSearch({ status: "loading" });
    try {
      const response = await fetch("/api/v1/places/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: term, precision: chosen }),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || !Array.isArray(body?.results)) {
        setSearch({ status: "error", message: body?.message ?? OFFLINE });
        return;
      }
      setSearch({ status: "done", results: body.results });
    } catch {
      if (!controller.signal.aborted) {
        setSearch({ status: "error", message: OFFLINE });
      }
    }
  }

  function schedule(term: string, chosen: PlacePrecision, wait: number) {
    stop();
    if (term.trim() === "") {
      setSearch({ status: "idle" });
      return;
    }
    timer.current = window.setTimeout(() => run(term, chosen), wait);
  }

  const results =
    search.status === "done" ? search.results.slice(0, MAX_RESULTS) : [];

  return (
    <div className={styles.search}>
      <fieldset className={styles.precisions}>
        <legend className={styles.label}>Quanto o lugar mostra</legend>
        {PLACE_PRECISIONS.map((option) => (
          <label key={option} className={styles.option}>
            <input
              type="radio"
              form=""
              name={name}
              value={option}
              checked={precision === option}
              onChange={() => {
                setPrecision(option);
                schedule(query, option, 0);
              }}
            />
            {PRECISION_LABELS[option]}
          </label>
        ))}
      </fieldset>

      <label className={styles.field}>
        <span className={styles.label}>Buscar lugar</span>
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          value={query}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          placeholder={HINTS[precision]}
          onChange={(event) => {
            setQuery(event.target.value);
            schedule(event.target.value, precision, WAIT_MS);
          }}
          onKeyDown={(event) => {
            // Enter busca na hora; sem isso, enviaria o momento.
            if (event.key !== "Enter" || event.metaKey || event.ctrlKey) {
              return;
            }
            event.preventDefault();
            schedule(query, precision, 0);
          }}
        />
      </label>

      <p
        className={
          search.status === "done" && results.length > 0
            ? styles.srOnly
            : styles.status
        }
        role="status"
      >
        {search.status === "loading" && "Buscando…"}
        {search.status === "error" && search.message}
        {search.status === "done" &&
          (results.length === 0
            ? "Nada encontrado. Tente outro nome ou outra precisão."
            : results.length === 1
              ? "Um lugar encontrado."
              : "Lugares encontrados.")}
      </p>

      {results.length > 0 && (
        <ul className={styles.results}>
          {results.map((place) => (
            <li key={place.id}>
              <button
                className={styles.result}
                type="button"
                onClick={() => onChoose(place)}
              >
                <span className={styles.resultTitle}>{place.name}</span>
                {detail(place) && (
                  <span className={styles.resultDetail}>{detail(place)}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className={styles.credit}>
        Dados ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
        >
          colaboradores do OpenStreetMap
        </a>
      </p>
    </div>
  );
}
