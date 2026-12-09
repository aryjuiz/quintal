import database from "infra/database";
import type { Viewer } from "models/session";

/** O que /conta mostra de uma passkey: nunca a chave nem a credencial. */
export type PasskeySummary = { id: string; name: string; createdAt: Date };

/** As passkeys de quem está olhando, da mais antiga à mais nova. */
export async function listPasskeys(viewer: Viewer): Promise<PasskeySummary[]> {
  const result = await database.query<{
    id: string;
    name: string | null;
    created_at: Date;
  }>({
    text: `SELECT id, name, created_at FROM passkeys
           WHERE user_id = $1 ORDER BY created_at, id`,
    values: [viewer.id],
  });
  return result.rows.map((row) => ({
    id: row.id,
    name: row.name ?? "Passkey",
    createdAt: row.created_at,
  }));
}
