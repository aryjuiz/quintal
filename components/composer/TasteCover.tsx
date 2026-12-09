import Image from "next/image";
import { CapaTipografica } from "components/comodos/CapaTipografica";
import styles from "./taste.module.css";

/**
 * A capa em 2:3 pelo `next/image` (o navegador não fala com o Open Library nem com o TMDB),
 * ou, sem capa, a inicial do título na cor do cômodo (`--cor`), como a capa
 * tipográfica dos Cômodos.
 */
export function TasteCover({
  coverUrl,
  width,
  title,
}: {
  coverUrl: string | null;
  width: number;
  title: string;
}) {
  const height = Math.round(width * 1.5);
  if (!coverUrl) {
    return (
      <span
        className={styles.coverEmpty}
        style={{ width, height, fontSize: width }}
      >
        <CapaTipografica title={title} by={null} tamanho="miniatura" />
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
