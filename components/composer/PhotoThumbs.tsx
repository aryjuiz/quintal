"use client";

import Image from "next/image";
import type { RefObject } from "react";
import type { ComposerPhoto } from "./PhotoPicker";
import styles from "./photo.module.css";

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

/**
 * A lista das fotos do composer: miniatura na proporção verdadeira, "Enviando"
 * enquanto sobe e, pronta, o campo de descrição; cada uma com o Tirar. Os
 * botões Tirar ficam em `removeButtons` (por chave), para o PhotoPicker mover
 * o foco ao tirar uma foto.
 */
export function PhotoThumbs({
  photos,
  removeButtons,
  onAltChange,
  onRemove,
}: {
  photos: ComposerPhoto[];
  removeButtons: RefObject<Map<string, HTMLButtonElement>>;
  onAltChange: (key: string, alt: string) => void;
  onRemove: (index: number) => void;
}) {
  if (photos.length === 0) return null;
  return (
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
                onChange={(event) => onAltChange(photo.key, event.target.value)}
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
              onClick={() => onRemove(index)}
            >
              Tirar
            </button>
          </li>
        );
      })}
    </ul>
  );
}
