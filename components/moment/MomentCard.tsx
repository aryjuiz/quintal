import { LightbulbIcon } from "@phosphor-icons/react/ssr";
import { AudienceBadge } from "components/badge/AudienceBadge";
import { formatTime } from "lib/dates";
import type { Moment } from "models/moment";
import { MomentMenu } from "./MomentMenu";
import { SongLine } from "./SongLine";
import styles from "./moment.module.css";

/** O texto vai como texto (o React escapa); as quebras de linha vêm do CSS. */
export function MomentCard({ moment }: { moment: Moment }) {
  const showTime = moment.occurredPrecision === "minute";
  return (
    <article className={styles.moment}>
      {moment.kind === "idea" && (
        <p className={styles.kind}>
          <LightbulbIcon size={16} aria-hidden="true" />
          Ideia
        </p>
      )}
      <p className={styles.body}>{moment.body}</p>
      {moment.song && <SongLine song={moment.song} />}
      <footer className={styles.meta}>
        {showTime && (
          <time dateTime={moment.occurredAt.toISOString()}>
            {formatTime(moment.occurredAt, moment.occurredTz)}
          </time>
        )}
        <AudienceBadge />
        <MomentMenu id={moment.id} />
      </footer>
    </article>
  );
}
