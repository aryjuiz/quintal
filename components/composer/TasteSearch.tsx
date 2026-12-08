"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { TasteItem } from "models/moment-data";
import type { TasteCopy } from "./taste-copy";
import { TasteCover } from "./TasteCover";
import music from "./music.module.css";
import styles from "./taste.module.css";

const WAIT_MS = 400;
const OFFLINE = "Não deu para buscar agora. Você pode escrever à mão.";

type Search =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; results: TasteItem[] }
  | { status: "error"; message: string };

/**
 * Busca com espera de 400 ms depois da última tecla (Enter busca na hora). O
 * termo vai no corpo de um POST, nunca na URL; cada busca nova cancela a
 * anterior. Mesmo jeito da busca de música.
 */
export function TasteSearch({
  copy,
  inputRef,
  onChoose,
}: {
  copy: TasteCopy;
  inputRef: RefObject<HTMLInputElement | null>;
  onChoose: (item: TasteItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<AbortController | null>(null);

  function stop() {
    window.clearTimeout(timer.current);
    pending.current?.abort();
  }

  useEffect(() => stop, []);

  async function run(term: string) {
    stop();
    const controller = new AbortController();
    pending.current = controller;
    setSearch({ status: "loading" });
    try {
      const response = await fetch(copy.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: term }),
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

  function change(value: string) {
    setQuery(value);
    stop();
    if (value.trim() === "") {
      setSearch({ status: "idle" });
      return;
    }
    timer.current = window.setTimeout(() => run(value), WAIT_MS);
  }

  const results = search.status === "done" ? search.results : [];

  return (
    <div className={music.search}>
      <label className={styles.field}>
        <span className={styles.label}>{copy.searchLabel}</span>
        <input
          ref={inputRef}
          className={music.input}
          type="search"
          value={query}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          placeholder={copy.placeholder}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            // Enter busca na hora; sem isso, enviaria o momento.
            if (event.key !== "Enter" || event.metaKey || event.ctrlKey) {
              return;
            }
            event.preventDefault();
            if (query.trim() !== "") run(query);
          }}
        />
      </label>

      <p
        className={
          search.status === "done" && results.length > 0
            ? music.srOnly
            : music.status
        }
        role="status"
      >
        {search.status === "loading" && "Buscando…"}
        {search.status === "error" && search.message}
        {search.status === "done" &&
          (results.length === 0
            ? "Nada encontrado. Tente outro nome ou escreva à mão."
            : copy.found(results.length))}
      </p>

      {results.length > 0 && (
        <ul className={music.results}>
          {results.map((item) => (
            <li key={item.id}>
              <button
                className={music.result}
                type="button"
                onClick={() => onChoose(item)}
              >
                <TasteCover
                  coverUrl={item.coverUrl}
                  width={32}
                  film={item.kind !== "book"}
                />
                <span className={music.resultText}>
                  <span className={music.resultTitle}>{item.title}</span>
                  {(item.creator || item.year) && (
                    <span className={music.resultArtist}>
                      {[item.creator, item.year].filter(Boolean).join(", ")}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {copy.attribution && (
        <p className={styles.attribution}>
          {copy.attributionLogo && (
            <Image
              className={styles.attributionLogo}
              src={copy.attributionLogo.src}
              alt={copy.attributionLogo.alt}
              width={copy.attributionLogo.width}
              height={copy.attributionLogo.height}
            />
          )}
          {copy.attribution}
        </p>
      )}
    </div>
  );
}
