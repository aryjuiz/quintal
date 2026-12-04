import { marginDate } from "lib/margin-date";
import styles from "./notebook.module.css";

export function DayMark({
  groupKey,
  todayKey,
}: {
  groupKey: string;
  todayKey: string;
}) {
  const { big, small, label } = marginDate(groupKey, todayKey);
  return (
    <time className={styles.dayMark} dateTime={groupKey}>
      <span className={styles.hidden}>{label}</span>
      <span className={styles.big} aria-hidden="true">
        {big}
      </span>
      {small ? (
        <span className={styles.small} aria-hidden="true">
          {small}
        </span>
      ) : null}
    </time>
  );
}
