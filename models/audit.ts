import type { PoolClient } from "pg";
import database from "infra/database";

export type AuditAction =
  | "consent.granted"
  | "consent.revoked"
  | "export.downloaded"
  | "deletion.requested"
  | "deletion.canceled";

export type AuditMetadata = Record<string, string | number | boolean>;

/**
 * Registra o que a pessoa fez com a própria conta. Nunca guarda conteúdo:
 * só tipos, versões e contagens. Aceita um cliente para entrar na mesma
 * transação de quem chama.
 */
export async function recordAuditEvent(
  userId: string,
  action: AuditAction,
  metadata: AuditMetadata = {},
  client?: PoolClient,
): Promise<void> {
  const statement = {
    text: "INSERT INTO audit_events (user_id, action, metadata) VALUES ($1, $2, $3)",
    values: [userId, action, JSON.stringify(metadata)],
  };
  if (client) await client.query(statement);
  else await database.query(statement);
}
