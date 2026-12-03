import { avatarTone, initials } from "lib/avatar";
import styles from "./avatar.module.css";

/** Iniciais e cor até as fotos chegarem. Decorativo: o nome vem ao lado. */
export function Avatar({
  id,
  name,
  size = "sm",
}: {
  id: string;
  name: string;
  size?: "sm" | "lg";
}) {
  return (
    <span
      className={`${styles.avatar} ${styles[avatarTone(id)]} ${styles[size]}`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
