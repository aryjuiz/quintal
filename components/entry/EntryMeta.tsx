import {
  LightbulbIcon,
  LockIcon,
  MapPinIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import type { ReactNode } from "react";
import { AudienceBadge } from "components/badge/AudienceBadge";
import { avatarTone, initials } from "lib/avatar";
import { COMODOS } from "lib/comodo";
import type { EntryAuthor, EntryData } from "./Entry";
import styles from "./entry.module.css";

const TONE = { a: styles.toneA, b: styles.toneB, c: styles.toneC };

/**
 * O rosto do amigo ou a marca quadrada do grupo, em cima da linha da margem.
 * Decorativos: o nome vem na primeira linha. O que é seu não tem rosto.
 */
export function AuthorMark({ author }: { author: EntryAuthor }) {
  if (author.kind === "own") return null;
  if (author.kind === "group") {
    return (
      <span
        className={styles.groupMark}
        style={{ background: COMODOS[author.color].color }}
        aria-hidden="true"
      >
        {author.mark}
      </span>
    );
  }
  if (author.avatarUrl) {
    return (
      <Image
        className={styles.face}
        src={author.avatarUrl}
        alt=""
        width={44}
        height={44}
        sizes="44px"
      />
    );
  }
  return (
    <span
      className={`${styles.face} ${styles.initials} ${TONE[avatarTone(author.name)]}`}
      aria-hidden="true"
    >
      {initials(author.name)}
    </span>
  );
}

const AUDIENCE = {
  private: { Icon: LockIcon, text: "Só eu" },
  circle: { Icon: UsersIcon, text: "para o círculo" },
} as const;

/** Nome (só dos outros), hora e público, separados por espaço. */
export function EntryMeta({
  entry,
  menu,
}: {
  entry: EntryData;
  menu?: ReactNode;
}) {
  const { author, time, audience, ownAudience, idea, place } = entry;
  const aud =
    audience === "group" || ownAudience !== undefined
      ? null
      : AUDIENCE[audience];
  return (
    <div className={styles.meta}>
      {author.kind !== "own" && (
        <span className={styles.name}>{author.name}</span>
      )}
      {author.kind === "group" && <span>{author.byline}</span>}
      {time && <time dateTime={time.iso}>{time.text}</time>}
      {ownAudience != null && <AudienceBadge audience={ownAudience} />}
      {aud && (
        <span className={styles.tag}>
          <aud.Icon size={15} aria-hidden="true" />
          {aud.text}
        </span>
      )}
      {idea && (
        <span className={styles.tag}>
          <LightbulbIcon size={15} aria-hidden="true" />
          Ideia
        </span>
      )}
      {place && (
        <span className={styles.tag}>
          <MapPinIcon size={15} aria-hidden="true" />
          {place}
        </span>
      )}
      {menu && <div className={styles.menu}>{menu}</div>}
    </div>
  );
}
