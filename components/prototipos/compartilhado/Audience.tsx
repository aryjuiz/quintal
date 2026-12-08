import { Lock, Users } from "@phosphor-icons/react";
import styles from "./audience.module.css";

export type Plateia = "Só eu" | "Meu círculo";

/** O público como no registro: ícone e texto, sem caixa nem cor. */
export default function Audience({ who }: { who: Plateia }) {
  const isPrivate = who === "Só eu";
  const Icon = isPrivate ? Lock : Users;
  return (
    <span className={styles.audience}>
      <Icon size={15} aria-hidden="true" />
      {isPrivate ? "Só eu" : "para o círculo"}
    </span>
  );
}
