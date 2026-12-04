"use client";

import { MusicNoteSimpleIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { SongSnapshot } from "models/moment-data";
import styles from "./music.module.css";

const WAIT_MS = 400;
const OFFLINE =
  "Não deu para buscar agora. Você pode escrever o nome da música à mão.";

type Search =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; results: SongSnapshot[] }
  | { status: "error"; message: string };

/**
 * Busca com espera de 400 ms depois da última tecla (Enter busca na hora).
 * O termo vai no corpo de um POST, nunca na URL. Cada busca nova cancela a
 * anterior, para uma resposta atrasada não tomar o lugar da mais recente.
 */
export function MusicSearch({
  inputRef,
  onChoose,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onChoose: (song: SongSnapshot) => void;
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
      const response = await fetch("/api/v1/music/search", {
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
    <div className={styles.search}>
      <label className={styles.field}>
        <span className={styles.label}>Buscar música</span>
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          value={query}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Nome da música ou de quem canta"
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
            ? styles.srOnly
            : styles.status
        }
        role="status"
      >
        {search.status === "loading" && "Buscando…"}
        {search.status === "error" && search.message}
        {search.status === "done" &&
          (results.length === 0
            ? "Nada encontrado. Tente outro nome ou escreva à mão."
            : results.length === 1
              ? "Uma música encontrada."
              : `${results.length} músicas encontradas.`)}
      </p>

      {results.length > 0 && (
        <ul className={styles.results}>
          {results.map((song) => (
            <li key={`${song.provider}:${song.providerId ?? song.title}`}>
              <button
                className={styles.result}
                type="button"
                onClick={() => onChoose(song)}
              >
                <Cover song={song} size={48} />
                <span className={styles.resultText}>
                  <span className={styles.resultTitle}>{song.title}</span>
                  <span className={styles.resultArtist}>
                    {song.album
                      ? `${song.artist} · ${song.album}`
                      : song.artist}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A capa pelo `next/image` (o navegador não fala com a CDN), ou um ícone. */
export function Cover({ song, size }: { song: SongSnapshot; size: number }) {
  if (!song.artworkUrl) {
    return (
      <span className={styles.coverEmpty} style={{ width: size, height: size }}>
        <MusicNoteSimpleIcon size={size / 2} aria-hidden="true" />
      </span>
    );
  }
  return (
    <Image
      className={styles.cover}
      src={song.artworkUrl}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
    />
  );
}
