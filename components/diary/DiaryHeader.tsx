import Link from "next/link";
import { Avatar } from "components/profile/Avatar";
import styles from "./diary.module.css";

/**
 * O título do diário e a frase da margem à esquerda; "Voltar a um dia" e o
 * avatar (para /eu) à direita. Sem filtros: na M1 não há amigos nem grupos.
 */
export function DiaryHeader({
  viewerId,
  name,
  title,
  jump,
}: {
  viewerId: string;
  name: string;
  title: string;
  jump: React.ReactNode;
}) {
  return (
    <header className={styles.bar}>
      <div>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.tagline}>O que é seu fica na margem.</p>
      </div>
      <div className={styles.barActions}>
        {jump}
        <Link className={styles.avatarLink} href="/eu">
          <Avatar id={viewerId} name={name} />
          <span className={styles.srOnly}>Seu perfil</span>
        </Link>
      </div>
    </header>
  );
}
