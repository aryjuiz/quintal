import styles from "./comodos.module.css";

/**
 * A capa de quem chegou sem imagem: o título em Literata e a autoria, sobre
 * a cor do cômodo, como uma edição sóbria de editora. Decorativa: o nome do
 * objeto já está no rótulo do botão.
 */
export function CapaTipografica({
  title,
  by,
}: {
  title: string;
  by: string | null;
}) {
  return (
    <span
      className={styles.typeCover}
      data-capa="tipografica"
      aria-hidden="true"
    >
      <span className={styles.typeTitle}>{title}</span>
      <span className={styles.typeRule} />
      {by ? <span className={styles.typeBy}>{by}</span> : null}
    </span>
  );
}
