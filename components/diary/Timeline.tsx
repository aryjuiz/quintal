import { MomentCard } from "components/moment/MomentCard";
import { formatGroupLabel, groupKey } from "lib/dates";
import type { Moment } from "models/moment";
import styles from "./diary.module.css";

type Group = { key: string; moments: Moment[] };

/**
 * Agrupa pela chave do dia, do mês ou do ano do momento. Um Map (e não só
 * vizinhos) junta um mesmo dia que a ordenação partiu em dois.
 */
function groupMoments(moments: Moment[]): Group[] {
  const groups = new Map<string, Moment[]>();
  for (const moment of moments) {
    const key = groupKey(
      moment.occurredAt,
      moment.occurredPrecision,
      moment.occurredTz,
    );
    groups.set(key, [...(groups.get(key) ?? []), moment]);
  }
  return Array.from(groups, ([key, items]) => ({ key, moments: items }));
}

export function Timeline({
  moments,
  todayKey,
}: {
  moments: Moment[];
  todayKey: string;
}) {
  return groupMoments(moments).map((group) => (
    <section
      key={group.key}
      className={styles.group}
      aria-labelledby={`dia-${group.key}`}
    >
      <h2 className={styles.dayLabel} id={`dia-${group.key}`}>
        <time dateTime={group.key}>
          {formatGroupLabel(group.key, todayKey)}
        </time>
      </h2>
      {group.moments.map((moment) => (
        <MomentCard key={moment.id} moment={moment} />
      ))}
    </section>
  ));
}
