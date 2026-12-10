"use client";

import Image from "next/image";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Dispatch,
  type Ref,
  type RefObject,
  type SetStateAction,
} from "react";
import { MEDIA_PER_MOMENT, mediaPath } from "lib/media";
import { checkPickedFiles, PICKED_MESSAGES } from "lib/photo-upload";
import type { MomentMedia } from "models/moment-data";
import { sendPhoto, UPLOAD_FAILED } from "./upload-photo";
import composer from "./composer.module.css";
import styles from "./photo.module.css";

/** Uma foto no composer: subindo (só a miniatura local) ou pronta (com id). */
export type ComposerPhoto = {
  key: string;
  /** `blob:` da foto escolhida agora, ou a rota da foto que o momento já tinha. */
  preview: string | null;
  alt: string;
} & (
  | { status: "uploading" }
  | { status: "ready"; id: string; width: number; height: number }
);

export type PhotoPickerHandle = { pick: () => void };

/** As fotos que o momento já tem, para editar. */
export function photosFromMedia(media: MomentMedia[] = []): ComposerPhoto[] {
  return media.map((item) => ({
    key: item.id,
    status: "ready",
    id: item.id,
    width: item.width,
    height: item.height,
    preview: mediaPath(item.id, "sm"),
    alt: item.alt ?? "",
  }));
}

/** O campo oculto `media`: as prontas, na ordem, com a descrição. */
export function mediaFieldValue(photos: ComposerPhoto[]): string {
  return JSON.stringify(
    photos.flatMap((photo) =>
      photo.status === "ready" ? [{ id: photo.id, alt: photo.alt.trim() }] : [],
    ),
  );
}

/**
 * Enter na descrição não envia o momento (o envio implícito do formulário);
 * Ctrl ou Cmd + Enter continua guardando.
 */
export function stopPlainEnter(event: {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  preventDefault: () => void;
}) {
  if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
  }
}

let nextKey = 0;

/**
 * Escolher, subir e descrever as fotos do momento. Quem abre o seletor é o
 * botão Fotos (`trigger`), pelo `handle.pick()`. Cada foto sobe na ordem da
 * escolha (um HEIC vira JPEG antes) e aparece já em miniatura, pelo `blob:`
 * local; pronta, ganha o campo de descrição. Tirar devolve o foco na hora (o
 * modo estrito roda efeitos duas vezes): à próxima foto, à anterior ou ao
 * botão Fotos.
 */
export function PhotoPicker({
  photos,
  onChange,
  trigger,
  handle,
}: {
  photos: ComposerPhoto[];
  onChange: Dispatch<SetStateAction<ComposerPhoto[]>>;
  trigger?: RefObject<HTMLButtonElement | null>;
  handle?: Ref<PhotoPickerHandle>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());
  const blobs = useRef(new Map<string, string>());
  const removed = useRef(new Set<string>());
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const full = photos.length >= MEDIA_PER_MOMENT;

  useImperativeHandle(handle, () => ({
    pick() {
      if (full) {
        setError(PICKED_MESSAGES.count);
        return;
      }
      setError(null);
      input.current?.click();
    },
  }));

  // As miniaturas locais saem da memória quando o composer sai da tela.
  useEffect(() => {
    const urls = blobs.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  function showLocal(key: string, file: File): string | null {
    // O Chrome não mostra HEIC: a miniatura espera a conversão.
    if (!file.type.startsWith("image/") || /hei[cf]/.test(file.type)) {
      return null;
    }
    const url = URL.createObjectURL(file);
    blobs.current.set(key, url);
    return url;
  }

  function forget(key: string) {
    const url = blobs.current.get(key);
    if (url) URL.revokeObjectURL(url);
    blobs.current.delete(key);
  }

  const update = (
    key: string,
    change: (photo: ComposerPhoto) => ComposerPhoto,
  ) =>
    onChange((current) =>
      current.map((photo) => (photo.key === key ? change(photo) : photo)),
    );

  /** Verdadeiro só quando a foto ficou pronta (e não foi tirada no meio). */
  async function send(key: string, file: File): Promise<boolean> {
    try {
      const outcome = await sendPhoto(file, {
        isRemoved: () => removed.current.has(key),
        onConverted: (jpeg) => {
          forget(key);
          const preview = showLocal(key, jpeg);
          update(key, (photo) => ({ ...photo, preview }));
        },
      });
      if (outcome.status === "removed") return false;
      const ready = outcome.photo;
      update(key, (photo) => ({
        key,
        preview: photo.preview,
        alt: photo.alt,
        status: "ready",
        id: ready.id,
        width: ready.width,
        height: ready.height,
      }));
      return true;
    } catch (caught) {
      forget(key);
      onChange((current) => current.filter((photo) => photo.key !== key));
      if (!removed.current.has(key)) {
        setError(caught instanceof Error ? caught.message : UPLOAD_FAILED);
      }
      return false;
    }
  }

  async function choose(list: FileList | null) {
    const { ok, problem } = checkPickedFiles(
      Array.from(list ?? []),
      photos.length,
    );
    setError(problem ? PICKED_MESSAGES[problem] : null);
    if (ok.length === 0) return;
    const added = ok.map((file) => {
      const key = `nova-${nextKey++}`;
      return {
        file,
        photo: {
          key,
          status: "uploading",
          preview: showLocal(key, file),
          alt: "",
        } satisfies ComposerPhoto,
      };
    });
    onChange((current) => [...current, ...added.map((item) => item.photo)]);
    setAnnounce(ok.length > 1 ? "Enviando as fotos." : "Enviando a foto.");
    // Uma de cada vez, na ordem da escolha: menos memória com fotos grandes.
    let sent = 0;
    for (const { file, photo } of added) {
      if (await send(photo.key, file)) sent++;
    }
    if (sent > 0) setAnnounce(sent > 1 ? "Fotos prontas." : "Foto pronta.");
    else setAnnounce("");
  }

  function remove(index: number) {
    const photo = photos[index];
    // Tirar uma foto resolve o "Cabem até 4" e qualquer aviso antigo.
    setError(null);
    removed.current.add(photo.key);
    forget(photo.key);
    const neighbor = photos[index + 1] ?? photos[index - 1];
    const target = neighbor
      ? removeButtons.current.get(neighbor.key)
      : trigger?.current;
    onChange((current) => current.filter((item) => item.key !== photo.key));
    target?.focus();
  }

  return (
    <div className={styles.picker}>
      <input
        ref={input}
        className={composer.srOnly}
        type="file"
        // Só image/*: com .heic na lista, o iOS entrega o HEIC original, e
        // converter 24 ou 48 MP no navegador passa do limite de canvas do iOS
        // (~16,7 MP) e da memória. Sem ela, o iOS converte para JPEG. Um HEIC
        // escolhido no computador ainda passa pelo heic-to.
        accept="image/*"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void choose(event.target.files);
          // O mesmo arquivo pode ser escolhido de novo depois de tirado.
          event.target.value = "";
        }}
      />
      <input type="hidden" name="media" value={mediaFieldValue(photos)} />

      {photos.length > 0 && (
        <ul className={styles.list} aria-label="Fotos do momento">
          {photos.map((photo, index) => {
            const n = index + 1;
            return (
              <li key={photo.key} className={styles.item}>
                <span
                  className={styles.thumb}
                  data-status={photo.status}
                  style={
                    photo.status === "ready"
                      ? { aspectRatio: `${photo.width} / ${photo.height}` }
                      : undefined
                  }
                >
                  {photo.preview && (
                    <Image
                      className={styles.image}
                      src={photo.preview}
                      alt=""
                      width={photo.status === "ready" ? photo.width : 0}
                      height={photo.status === "ready" ? photo.height : 0}
                      unoptimized
                    />
                  )}
                </span>
                {photo.status === "ready" ? (
                  <input
                    className={styles.alt}
                    type="text"
                    aria-label={`Descrição da foto ${n}`}
                    placeholder="Descrição da foto"
                    maxLength={500}
                    value={photo.alt}
                    onKeyDown={stopPlainEnter}
                    onChange={(event) => {
                      const alt = event.target.value;
                      update(photo.key, (item) => ({ ...item, alt }));
                    }}
                  />
                ) : (
                  <span className={styles.sending}>Enviando</span>
                )}
                <button
                  ref={(node) => {
                    if (node) removeButtons.current.set(photo.key, node);
                    else removeButtons.current.delete(photo.key);
                  }}
                  className={styles.remove}
                  type="button"
                  aria-label={`Tirar a foto ${n}`}
                  onClick={() => remove(index)}
                >
                  Tirar
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className={composer.srOnly} aria-live="polite">
        {announce}
      </p>
      {error && (
        <p className={composer.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
