import styles from "./brand.module.css";

/**
 * A marca: o Q é uma xícara vista de cima. Uma só, nos modos claro e escuro.
 * O resto da palavra tem `data-wordmark="resto"` para o menu de ícones
 * esconder e deixar só a xícara.
 */
export function Wordmark() {
  return (
    <p
      className={styles.wordmark}
      role="img"
      aria-label="Quintal"
      translate="no"
    >
      <span className={styles.word} aria-hidden="true">
        <svg className={styles.q} viewBox="0 0 30 36">
          <path
            d="M9.5 9.2c-1.6-1.6.2-3.2 1-4.6.7-1.3-.1-2.4-.8-3.1"
            strokeWidth="1.5"
          />
          <path
            d="M14.5 9.2c-1.6-1.6.2-3.2 1-4.6.7-1.3-.1-2.4-.8-3.1"
            strokeWidth="1.5"
          />
          <circle cx="12.5" cy="23" r="10.5" />
          <circle
            cx="12.5"
            cy="23"
            r="6.2"
            fill="currentColor"
            fillOpacity="0.3"
            stroke="none"
          />
          <path d="M20.6 28.6c1.4 2.6 3.8 3.9 6 3.2" />
          <path d="M22.4 26.2c2.2 0 3.4 1.2 3.5 2.6" />
        </svg>
        <span data-wordmark="resto">uintal</span>
      </span>
    </p>
  );
}
