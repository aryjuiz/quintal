import database from "infra/database";
import { ValidationError } from "infra/errors";
import { recordAuditEvent } from "models/audit";

export type ConsentKind = "age_18" | "terms" | "sensitive_data";

/** Versão dos textos de consentimento, dos Termos e da Política. */
export const CONSENT_VERSION = "2026-12";

/** Cada um é pedido e guardado separadamente, nesta ordem. */
export const REQUIRED_CONSENTS: readonly ConsentKind[] = [
  "age_18",
  "terms",
  "sensitive_data",
];

function isConsentKind(value: unknown): value is ConsentKind {
  return REQUIRED_CONSENTS.includes(value as ConsentKind);
}

/** Registra os consentimentos na versão atual. Repetir não duplica. */
export async function grantConsents(
  userId: string,
  kinds: ConsentKind[],
): Promise<void> {
  if (kinds.length === 0 || !kinds.every(isConsentKind)) {
    throw new ValidationError({ message: "Consentimento desconhecido." });
  }
  const ordered = REQUIRED_CONSENTS.filter((kind) => kinds.includes(kind));
  await database.withTransaction(async (client) => {
    await client.query({
      text: `INSERT INTO consents (user_id, kind, version)
             SELECT $1, kind, $3 FROM unnest($2::text[]) AS kind
             ON CONFLICT (user_id, kind, version) WHERE revoked_at IS NULL
             DO NOTHING`,
      values: [userId, ordered, CONSENT_VERSION],
    });
    await recordAuditEvent(
      userId,
      "consent.granted",
      { kinds: ordered.join(","), version: CONSENT_VERSION },
      client,
    );
  });
}

/** O que ainda falta aceitar na versão atual, na ordem de REQUIRED_CONSENTS. */
export async function missingConsents(userId: string): Promise<ConsentKind[]> {
  const result = await database.query<{ kind: ConsentKind }>({
    text: `SELECT kind FROM consents
           WHERE user_id = $1 AND version = $2 AND revoked_at IS NULL`,
    values: [userId, CONSENT_VERSION],
  });
  const active = new Set(result.rows.map((row) => row.kind));
  return REQUIRED_CONSENTS.filter((kind) => !active.has(kind));
}

/** Retira um consentimento ativo. Sem nada ativo, não há o que registrar. */
export async function revokeConsent(
  userId: string,
  kind: ConsentKind,
): Promise<void> {
  if (!isConsentKind(kind)) {
    throw new ValidationError({ message: "Consentimento desconhecido." });
  }
  await database.withTransaction(async (client) => {
    const revoked = await client.query<{ version: string }>({
      text: `UPDATE consents SET revoked_at = now()
             WHERE user_id = $1 AND kind = $2 AND revoked_at IS NULL
             RETURNING version`,
      values: [userId, kind],
    });
    if (revoked.rowCount === 0) return;
    await recordAuditEvent(
      userId,
      "consent.revoked",
      { kind, version: revoked.rows.map((row) => row.version).join(",") },
      client,
    );
  });
}
