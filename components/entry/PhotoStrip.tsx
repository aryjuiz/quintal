import Image from "next/image";
import type { Photo } from "./Entry";
import styles from "./attachment.module.css";

const SHOWN = 3;

/** Até três fotos numa grade 1,6 : 1 : 1, com "+N" sobre a última. */
export function PhotoStrip({
  photos,
  more = 0,
}: {
  photos: Photo[];
  more?: number;
}) {
  const shown = photos.slice(0, SHOWN);
  const extra = more + (photos.length - shown.length);
  const count =
    shown.length === 1 ? styles.one : shown.length === 2 ? styles.two : null;
  return (
    <div className={count ? `${styles.photos} ${count}` : styles.photos}>
      {shown.map((photo, index) => (
        <div key={`${photo.src}-${index}`} className={styles.photo}>
          <Image
            className={styles.photoImage}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(max-width: 759px) 60vw, 320px"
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
