import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Composer } from "components/composer/Composer";
import styles from "components/composer/composer.module.css";
import { NotFoundError } from "infra/errors";
import { zonedInputValue } from "lib/local-input";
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

  return (
    <main className={styles.page}>
      <header className={styles.bar}>
        <Link className={styles.cancel} href="/diario">
          Cancelar
        </Link>
        <h1 className={styles.title}>Editar momento</h1>
        <span />
      </header>
      <Composer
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
        }}
      />
    </main>
  );
}
