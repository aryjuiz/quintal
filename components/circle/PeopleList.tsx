import Link from "next/link";
import { Avatar } from "components/profile/Avatar";
import type { Person } from "models/circle";
import styles from "./circle.module.css";

/**
 * Uma lista de pessoas: rosto, nome e @. Cada linha tem um botão (POST) que
 * leva só o id da outra pessoa; a ação refaz o resto pela sessão.
 */
export function PeopleList({
  people,
  action,
  buttonLabel,
  linkToPage = false,
}: {
  people: Person[];
  action: (formData: FormData) => Promise<void>;
  buttonLabel: string;
  linkToPage?: boolean;
}) {
  return (
    <ul className={styles.list}>
      {people.map((person) => {
        const who = (
          <>
            <Avatar id={person.id} name={person.name} />
            <span className={styles.who}>
              <span className={styles.name}>{person.name}</span>
              {person.username && (
                <span className={styles.handle}>{`@${person.username}`}</span>
              )}
            </span>
          </>
        );
        return (
          <li className={styles.row} key={person.id}>
            {linkToPage && person.username ? (
              <Link
                className={styles.person}
                href={`/pessoas/${person.username}`}
              >
                {who}
              </Link>
            ) : (
              <div className={styles.person}>{who}</div>
            )}
            <form action={action}>
              <input type="hidden" name="id" value={person.id} />
              <button
                className={styles.remove}
                type="submit"
                aria-label={`${buttonLabel}: ${person.name}`}
              >
                {buttonLabel}
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
