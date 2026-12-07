import { MusicNoteSimpleIcon } from "@phosphor-icons/react/ssr";
import type { SongSnapshot } from "models/moment-data";
import styles from "./moment.module.css";

/** "♪ título — artista" no cartão. O texto vai como texto (o React escapa). */
export function SongLine({ song }: { song: SongSnapshot }) {
  return (
    <p className={styles.song}>
      <MusicNoteSimpleIcon size={16} aria-hidden="true" />
      <span className={styles.srOnly}>Música: </span>
      <span className={styles.songText}>
        {`${song.title} — ${song.artist}`}
      </span>
    </p>
  );
}
