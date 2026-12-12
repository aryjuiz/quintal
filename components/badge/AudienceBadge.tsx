import { AudienceIcon } from "components/audience/audience-icons";
import { audienceLabel, type Audience } from "lib/audience";
import styles from "./badge.module.css";

const TONE = {
  private: styles.private,
  circle: styles.circle,
  quintal: styles.quintal,
} as const;

/** Quem pode ler: ícone, nome e cor juntos. Sem plateia dita, "Só eu". */
export function AudienceBadge({
  audience = "private",
}: {
  audience?: Audience;
}) {
  return (
    <span className={`${styles.badge} ${TONE[audience]}`}>
      <AudienceIcon audience={audience} size={14} weight="bold" />
      {audienceLabel(audience)}
    </span>
  );
}
