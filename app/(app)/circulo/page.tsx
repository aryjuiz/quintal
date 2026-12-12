import type { Metadata } from "next";
import { AddByUsername } from "components/circle/AddByUsername";
import { PeopleList } from "components/circle/PeopleList";
import styles from "components/circle/circle.module.css";
import {
  CIRCLE_SOFT_LIMIT,
  listCirclesIRead,
  listMembers,
} from "models/circle";
import { requireConsentedViewer } from "models/session";
import { leaveCircleAction, removeMemberAction } from "./actions";

export const metadata: Metadata = {
  title: "Círculo · Quintal",
  robots: { index: false },
};

export default async function CirclePage() {
  const viewer = await requireConsentedViewer();
  const [members, reading] = await Promise.all([
    listMembers(viewer),
    listCirclesIRead(viewer),
  ]);
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Círculo</h1>

      <section className={styles.section} aria-labelledby="quem-le">
        <h2 className={styles.heading} id="quem-le">
          Quem lê o seu diário
        </h2>
        <AddByUsername />
        {members.length >= CIRCLE_SOFT_LIMIT && (
          <p className={styles.note}>
            Seu círculo está ficando grande. Ele é para quem você quer perto.
          </p>
        )}
        {members.length === 0 ? (
          <p className={styles.empty}>
            Ninguém lê o seu diário ainda. Adicione alguém pelo @.
          </p>
        ) : (
          <PeopleList
            people={members}
            action={removeMemberAction}
            buttonLabel="Tirar do círculo"
          />
        )}
      </section>

      {reading.length > 0 && (
        <section className={styles.section} aria-labelledby="diarios-que-le">
          <h2 className={styles.heading} id="diarios-que-le">
            Diários que você lê
          </h2>
          <PeopleList
            people={reading}
            action={leaveCircleAction}
            buttonLabel="Sair"
            linkToPage
          />
        </section>
      )}
    </main>
  );
}
