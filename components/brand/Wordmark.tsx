import mode from "./mode.module.css";
import styles from "./brand.module.css";

/** No Café o Q é uma xícara vista de cima; no Vinho, o t é uma taça. */
export function Wordmark() {
  return (
    <p
      className={styles.wordmark}
      role="img"
      aria-label="Quintal"
      translate="no"
    >
      <span className={`${styles.word} ${mode.cafe}`} aria-hidden="true">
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
        uintal
      </span>
      <span className={`${styles.word} ${mode.vinho}`} aria-hidden="true">
        Quin
        <svg className={styles.t} viewBox="0 9.5 18 22.5">
          <path d="M1.5 11.5h15" />
          <path d="M3.2 11.5c0 5.4 2.4 8.6 5.8 8.6s5.8-3.2 5.8-8.6" />
          <path
            d="M4 14.5c.6 2.8 2.4 4.4 5 4.4s4.4-1.6 5-4.4z"
            fill="currentColor"
            fillOpacity="0.45"
            stroke="none"
          />
          <path d="M9 20.1v9.4" />
          <path d="M5.2 30.5h7.6" />
        </svg>
        al
      </span>
    </p>
  );
}
