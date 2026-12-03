import Link from "next/link";
import { Wordmark } from "components/brand/Wordmark";
import { Avatar } from "components/profile/Avatar";
import styles from "./diary.module.css";

/** A marca à esquerda; "Voltar a um dia" e o avatar (para /eu) à direita. */
export function DiaryHeader({
  viewerId,
  name,
  jump,
}: {
  viewerId: string;
  name: string;
  jump: React.ReactNode;
}) {
  return (
    <header className={styles.bar}>
      <Wordmark />
      <div className={styles.barActions}>
        {jump}
        <Link className={styles.avatarLink} href="/eu" aria-label="Seu perfil">
          <Avatar id={viewerId} name={name} />
        </Link>
      </div>
    </header>
  );
}
