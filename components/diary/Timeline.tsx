import { Entry, entryFromMoment } from "components/entry/Entry";
import { MomentMenu } from "components/moment/MomentMenu";
import { DayMark } from "components/notebook/DayMark";
import type { Audience } from "lib/audience";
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

/**
 * Os dias do caderno: a data na margem e os registros à direita dela. Os
 * registros ficam irmãos dentro do dia (o fio entre eles é `.entry + .entry`).
 * O nome do dia vai como rótulo da seção; a margem mostra o número.
 */
export function Timeline({
  moments,
  todayKey,
  audiences,
  ended = false,
}: {
  moments: Moment[];
  todayKey: string;
  /** A plateia de cada momento, lida de uma vez pela página. */
  audiences: Map<string, Audience>;
  /** Não há página mais antiga: a lista termina. */
  ended?: boolean;
}) {
  return (
    <>
      {groupMoments(moments).map((group) => (
        <section
          key={group.key}
          className={styles.day}
          aria-label={formatGroupLabel(group.key, todayKey)}
        >
          <div className={styles.dayMark}>
            <DayMark groupKey={group.key} todayKey={todayKey} />
          </div>
          {group.moments.map((moment) => (
            <Entry
              key={moment.id}
              entry={entryFromMoment(moment, audiences.get(moment.id) ?? null)}
              menu={<MomentMenu id={moment.id} />}
            />
          ))}
        </section>
      ))}
      {ended && <p className={styles.end}>Você está em dia.</p>}
    </>
  );
}
