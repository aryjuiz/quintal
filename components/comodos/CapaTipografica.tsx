import styles from "./comodos.module.css";

/**
 * A capa de quem chegou sem imagem: o título em Literata e a autoria (ou o
 * ano), sobre a cor do cômodo, como uma edição sóbria de editora. Na estante
 * ela é grande; no registro do diário, pequena; no composer, só a inicial.
 * Decorativa: o nome do objeto já está no rótulo ou no texto ao lado.
 */
export function CapaTipografica({
  title,
  by,
  tamanho = "estante",
}: {
  title: string;
  by: string | null;
  tamanho?: "estante" | "registro" | "miniatura";
}) {
  if (tamanho === "miniatura") {
    return (
      <span
        className={`${styles.typeCover} ${styles.typeMini}`}
        data-capa="tipografica"
        aria-hidden="true"
      >
        {title.trim().charAt(0).toLocaleUpperCase("pt-BR")}
      </span>
    );
  }
  return (
    <span
      className={`${styles.typeCover} ${tamanho === "registro" ? styles.typeSmall : ""}`}
      data-capa="tipografica"
      aria-hidden="true"
    >
      <span className={styles.typeTitle}>{title}</span>
      <span className={styles.typeRule} />
      {by ? <span className={styles.typeBy}>{by}</span> : null}
    </span>
  );
}
