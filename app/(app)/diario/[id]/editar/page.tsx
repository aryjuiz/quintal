import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CancelLink } from "components/composer/CancelLink";
import { Composer } from "components/composer/Composer";
import styles from "components/composer/composer.module.css";
import { Notebook } from "components/notebook/Notebook";
import { NotFoundError } from "infra/errors";
import { zonedInputValue } from "lib/local-input";
import { readAudiences } from "models/audience";
import { listMembers } from "models/circle";
import { findOwnMoment, type Moment } from "models/moment";
import { requireConsentedViewer } from "models/session";

export const metadata: Metadata = { title: "Editar momento · Quintal" };

export default async function EditMomentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await requireConsentedViewer();
  const { id } = await params;
  let moment: Moment;
  try {
    moment = await findOwnMoment(viewer, id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  const [audiences, members] = await Promise.all([
    readAudiences(viewer, [moment.id]),
    listMembers(viewer),
  ]);

  return (
    <main className={styles.page}>
      <header className={styles.bar}>
        <CancelLink initialBody={moment.body} />
        <h1 className={styles.title}>Editar momento</h1>
        <span />
      </header>
      <Notebook>
        <Composer
          audience={audiences.get(moment.id) ?? "private"}
          members={members}
          moment={{
            id: moment.id,
            body: moment.body,
            kind: moment.kind,
            local: zonedInputValue(
              moment.occurredAt,
              moment.occurredTz,
              moment.occurredPrecision,
            ),
            precision: moment.occurredPrecision,
            tz: moment.occurredTz,
            song: moment.song,
            taste: moment.taste,
            place: moment.place,
            media: moment.media,
          }}
        />
      </Notebook>
    </main>
  );
}
