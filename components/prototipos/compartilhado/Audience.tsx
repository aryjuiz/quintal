import { Leaf, Lock } from "@phosphor-icons/react";
import styles from "./audience.module.css";

export type Plateia = "Só eu" | "Meu círculo";

/** Plateia sempre com cor, ícone e texto: nunca só cor. */
export default function Audience({ who }: { who: Plateia }) {
  const isPrivate = who === "Só eu";
  const Icon = isPrivate ? Lock : Leaf;
  return (
    <span
      className={`${styles.badge} ${isPrivate ? styles.private : styles.circle}`}
    >
      <Icon size={14} weight="bold" aria-hidden="true" />
      {who}
    </span>
  );
}
