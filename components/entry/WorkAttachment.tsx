import { BooksIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";
import { CapaTipografica } from "components/comodos/CapaTipografica";
import type { Work } from "./Entry";
import styles from "./attachment.module.css";

const SIZES = {
  livro: { width: 76, height: 114, sizes: "(max-width: 759px) 64px, 76px" },
  filme: { width: 76, height: 114, sizes: "(max-width: 759px) 64px, 76px" },
  disco: { width: 104, height: 104, sizes: "(max-width: 759px) 88px, 104px" },
} as const;

/**
 * Cinco estrelas pequenas na cor do cômodo; meia estrela por gradiente.
 * `decorative` some para o leitor de tela (quando outro campo já diz a nota).
 */
export function Stars({
  rating,
  decorative = false,
}: {
  rating: number;
  decorative?: boolean;
}) {
  const value = Math.min(5, Math.max(0, Math.round(rating * 2) / 2));
  return (
    <span
      className={styles.stars}
      {...(decorative
        ? { "aria-hidden": true }
        : {
            role: "img",
            "aria-label": `Nota ${value.toLocaleString("pt-BR")} de 5`,
          })}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`${styles.star} ${
            value >= n ? styles.full : value >= n - 0.5 ? styles.half : ""
          }`}
        />
      ))}
    </span>
  );
}

/** "Na Biblioteca, em Lidos": leva à estante quando há endereço. */
export function Destination({ text, href }: { text: string; href?: string }) {
  const content = (
    <>
      <BooksIcon size={15} aria-hidden="true" />
      {text}
    </>
  );
  return (
    <p className={styles.destinationLine}>
      {href ? (
        <Link className={styles.destination} href={href}>
          {content}
        </Link>
      ) : (
        <span className={styles.destination}>{content}</span>
      )}
    </p>
  );
}

/** A capa à esquerda, com a proporção do objeto; a ficha à direita. */
export function WorkAttachment({
  work,
  destination,
}: {
  work: Work;
  destination?: string;
}) {
  const size = SIZES[work.comodo];
  const alt = `${work.comodo === "filme" ? "Pôster" : "Capa"} de ${work.title}`;
  return (
    <div className={styles.work}>
      <span className={`${styles.cover} ${styles[work.comodo]}`}>
        {work.coverUrl ? (
          <Image
            className={styles.coverImage}
            src={work.coverUrl}
            alt={alt}
            width={size.width}
            height={size.height}
            sizes={size.sizes}
          />
        ) : work.comodo !== "disco" ? (
          <CapaTipografica
            title={work.title}
            by={work.year ? String(work.year) : null}
            tamanho="registro"
          />
        ) : null}
      </span>
      <div className={styles.card}>
        <p className={styles.title}>{work.title}</p>
        {(work.by || work.year) && (
          <p className={styles.by}>
            {[work.by, work.year].filter(Boolean).join(", ")}
          </p>
        )}
        {work.rating !== undefined && <Stars rating={work.rating} />}
        {destination && <Destination text={destination} href={work.href} />}
      </div>
    </div>
  );
}
