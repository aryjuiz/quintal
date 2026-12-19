import Image from "next/image";
import type { CSSProperties } from "react";
import type { Photo } from "./Entry";
import styles from "./attachment.module.css";

const SHOWN = 3;

/**
 * Até três fotos numa grade 1,6 : 1 : 1, com "+N" sobre a última; uma foto
 * sozinha, quando o tamanho é conhecido, fica na proporção verdadeira.
 *
 * Foto de verdade (com `placeholder`) é privada: vai sem o otimizador, que a
 * guardaria num cache de todos, e chega pela rota que confere a permissão. A
 * prévia borrada aparece enquanto ela carrega. Os protótipos seguem pelo
 * `/_next/image`.
 */
export function PhotoStrip({
  photos,
  more = 0,
}: {
  photos: Photo[];
  more?: number;
}) {
  const shown = photos.slice(0, SHOWN);
  const extra = more + (photos.length - shown.length);
  const single = shown.length === 1 ? shown[0] : null;
  const ratio =
    single?.width && single.height ? single.width / single.height : null;
  const count = ratio
    ? styles.single
    : shown.length === 1
      ? styles.one
      : shown.length === 2
        ? styles.two
        : null;
  return (
    <div
      className={count ? `${styles.photos} ${count}` : styles.photos}
      style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}
    >
      {shown.map((photo, index) => (
        <div key={`${photo.src}-${index}`} className={styles.photo}>
          <Image
            className={styles.photoImage}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(max-width: 759px) 60vw, 320px"
            {...(photo.placeholder
              ? {
                  unoptimized: true,
                  placeholder: photo.placeholder as `data:image/${string}`,
                }
              : {})}
          />
          {index === shown.length - 1 && extra > 0 && (
            <span className={styles.more}>
              <span aria-hidden="true">{`+${extra}`}</span>
              <span className={styles.srOnly}>
                {extra === 1 ? "e mais 1 foto" : `e mais ${extra} fotos`}
              </span>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
