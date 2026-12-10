import {
  CompassIcon,
  HouseIcon,
  PlusIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Wordmark } from "components/brand/Wordmark";
import { Avatar } from "components/profile/Avatar";
import { COMODOS, type Comodo } from "lib/comodo";
import type { NavPlace } from "lib/nav";
import styles from "./shell.module.css";

export type ShellPerson = {
  id: string;
  name: string;
  diaryTitle: string | null;
};

/** A forma de cada Cômodo no menu: lombada, disco ou foto deitada. */
const SHAPES: Record<Comodo, "lombada" | "disco" | "foto"> = {
  livro: "lombada",
  filme: "lombada",
  disco: "disco",
  foto: "foto",
};

const ROOMS: Comodo[] = ["livro", "filme", "disco", "foto"];

function Item({
  href,
  label,
  icon,
  current,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  current: boolean;
}) {
  return (
    <li>
      <Link
        className={styles.item}
        href={href}
        aria-label={label}
        aria-current={current ? "page" : undefined}
      >
        {icon}
        <span className={styles.label}>{label}</span>
      </Link>
    </li>
  );
}

/**
 * O menu da esquerda: a marca; Início e Explorar; os Cômodos, cada um com a
 * sua cor numa forma que lembra o objeto; o botão Escrever; a pessoa no
 * rodapé. Sem Amigos e Grupos até a M3. De 760 a 1099 px vira só ícones.
 */
export function SideMenu({
  current,
  person,
}: {
  current: NavPlace | null;
  person: ShellPerson;
}) {
  return (
    <nav className={styles.menu} aria-label="Menu">
      <div className={styles.brand}>
        <Wordmark />
      </div>
      <ul className={styles.list}>
        <Item
          href="/diario"
          label="Início"
          icon={<HouseIcon size={20} aria-hidden="true" />}
          current={current === "inicio"}
        />
        <Item
          href="/busca"
          label="Explorar"
          icon={<CompassIcon size={20} aria-hidden="true" />}
          current={current === "explorar"}
        />
        <Item
          href="/circulo"
          label="Círculo"
          icon={<UsersThreeIcon size={20} aria-hidden="true" />}
          current={false}
        />
      </ul>
      <hr className={styles.sep} />
      <p className={styles.groupTitle}>Seus cômodos</p>
      <ul className={styles.list}>
        {ROOMS.map((comodo) => {
          const info = COMODOS[comodo];
          return (
            <Item
              key={comodo}
              href={`/comodos/${info.slug}`}
              label={info.room}
              icon={
                <span className={styles.shape} aria-hidden="true">
                  <i
                    data-forma={SHAPES[comodo]}
                    style={{ "--cor": info.color } as CSSProperties}
                  />
                </span>
              }
              current={current === comodo}
            />
          );
        })}
      </ul>
      <Link
        className={styles.write}
        href="/diario/novo"
        aria-label="Escrever"
        aria-current={current === "escrever" ? "page" : undefined}
      >
        <PlusIcon size={20} weight="bold" aria-hidden="true" />
        <span className={styles.label}>Escrever</span>
      </Link>
      <Link
        className={styles.person}
        href="/eu"
        aria-current={current === "eu" ? "page" : undefined}
      >
        <Avatar id={person.id} name={person.name} />
        {/* O nome do link vem do texto (nome, título e "seu perfil"), não de
            aria-label: quem usa voz fala o que vê (WCAG 2.5.3). */}
        <span className={styles.label}>
          <b className={styles.personName}>{person.name}</b>
          <span className={styles.personTitle}>
            {person.diaryTitle ?? "Meu diário"}
          </span>
          <span className={styles.srOnly}>, seu perfil</span>
        </span>
      </Link>
    </nav>
  );
}
