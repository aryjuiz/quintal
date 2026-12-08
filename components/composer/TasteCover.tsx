import { BookOpenIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import styles from "./taste.module.css";

/**
 * A capa em 2:3 pelo `next/image` (o navegador não fala com o Open Library),
 * ou a lombada vazia na cor do cômodo quando não há capa.
 */
export function TasteCover({
  coverUrl,
  width,
}: {
  coverUrl: string | null;
  width: number;
}) {
  const height = Math.round(width * 1.5);
  if (!coverUrl) {
    return (
      <span className={styles.coverEmpty} style={{ width, height }}>
        <BookOpenIcon size={Math.round(width * 0.6)} aria-hidden="true" />
      </span>
    );
  }
  return (
    <Image
      className={styles.cover}
      src={coverUrl}
      alt=""
      width={width}
      height={height}
      sizes={`${width}px`}
    />
  );
}
