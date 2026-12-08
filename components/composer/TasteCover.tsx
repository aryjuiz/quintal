import { BookOpenIcon, FilmSlateIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import styles from "./taste.module.css";

/**
 * A capa em 2:3 pelo `next/image` (o navegador não fala com o Open Library nem com o TMDB),
 * ou a capa vazia na cor do cômodo (`--cor`) quando não há capa.
 */
export function TasteCover({
  coverUrl,
  width,
  film = false,
}: {
  coverUrl: string | null;
  width: number;
  film?: boolean;
}) {
  const Icon = film ? FilmSlateIcon : BookOpenIcon;
  const height = Math.round(width * 1.5);
  if (!coverUrl) {
    return (
      <span className={styles.coverEmpty} style={{ width, height }}>
        <Icon size={Math.round(width * 0.6)} aria-hidden="true" />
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
