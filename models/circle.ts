import type { PoolClient } from "pg";
import database from "infra/database";
import { ValidationError } from "infra/errors";
import type { Viewer } from "models/session";

export type Person = { id: string; name: string; username: string | null };

/** Passou disto, a tela avisa com delicadeza; o limite duro é CIRCLE_MAX. */
export const CIRCLE_SOFT_LIMIT = 15;
export const CIRCLE_MAX = 25;

const FOREIGN_KEY_VIOLATION = "23503";

async function run(client: PoolClient | null, text: string, values: unknown[]) {
  return client ? client.query(text, values) : database.query({ text, values });
}

/** O id do círculo da pessoa, criando se ainda não houver. */
export async function ensureCircle(
  client: PoolClient | null,
  ownerId: string,
): Promise<string> {
  await run(
    client,
    `INSERT INTO circles (owner_id) VALUES ($1)
     ON CONFLICT (owner_id) DO NOTHING`,
    [ownerId],
  );
  const result = await run(
    client,
    "SELECT id FROM circles WHERE owner_id = $1",
    [ownerId],
  );
  return result.rows[0].id as string;
}

/** Quem está no meu círculo, em ordem de nome. */
export async function listMembers(viewer: Viewer): Promise<Person[]> {
  const result = await database.query({
    text: `SELECT u.id, u.name, u.username
           FROM circles c
           JOIN circle_members m ON m.circle_id = c.id
           JOIN users u ON u.id = m.user_id
           WHERE c.owner_id = $1
             AND NOT EXISTS (SELECT 1 FROM deletion_requests dr
                              WHERE dr.user_id = u.id
                                AND dr.canceled_at IS NULL)
           ORDER BY u.name, u.id`,
    values: [viewer.id],
  });
  return result.rows as Person[];
}

/**
 * Põe a pessoa no meu círculo. Quem já está fica como estava (o `joined_at`
 * não muda). A linha do círculo é travada antes de contar, para duas entradas
 * ao mesmo tempo não passarem de CIRCLE_MAX.
 */
export async function addMember(viewer: Viewer, userId: string): Promise<void> {
  if (userId === viewer.id) {
    throw new ValidationError({
      message: "Você não pode entrar no próprio círculo.",
    });
  }
  try {
    await database.withTransaction(async (client) => {
      const circleId = await ensureCircle(client, viewer.id);
      await client.query("SELECT 1 FROM circles WHERE id = $1 FOR UPDATE", [
        circleId,
      ]);
      const existing = await client.query(
        "SELECT 1 FROM circle_members WHERE circle_id = $1 AND user_id = $2",
        [circleId, userId],
      );
      if (existing.rowCount) return;
      const count = await client.query(
        "SELECT count(*)::int AS total FROM circle_members WHERE circle_id = $1",
        [circleId],
      );
      if (count.rows[0].total >= CIRCLE_MAX) {
        throw new ValidationError({
          message: `Seu círculo chegou a ${CIRCLE_MAX} pessoas.`,
        });
      }
      await client.query(
        "INSERT INTO circle_members (circle_id, user_id) VALUES ($1, $2)",
        [circleId, userId],
      );
    });
  } catch (error) {
    if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) {
      throw new ValidationError({ message: "Não achamos essa pessoa." });
    }
    throw error;
  }
}

/** Tira a pessoa do meu círculo. Quem não estava lá não é erro. */
export async function removeMember(
  viewer: Viewer,
  userId: string,
): Promise<void> {
  await database.query({
    text: `DELETE FROM circle_members
           WHERE user_id = $2
             AND circle_id IN (SELECT id FROM circles WHERE owner_id = $1)`,
    values: [viewer.id, userId],
  });
}

/** Sai do círculo de `ownerId`. Silencioso, mesmo se nunca esteve ou se não existe. */
export async function leaveCircle(
  viewer: Viewer,
  ownerId: string,
): Promise<void> {
  await database.query({
    text: `DELETE FROM circle_members
           WHERE user_id = $1
             AND circle_id IN (SELECT id FROM circles WHERE owner_id = $2)`,
    values: [viewer.id, ownerId],
  });
}

/** Os donos dos círculos em que estou, em ordem de nome. */
export async function listCirclesIRead(viewer: Viewer): Promise<Person[]> {
  const result = await database.query({
    text: `SELECT u.id, u.name, u.username
           FROM circle_members m
           JOIN circles c ON c.id = m.circle_id
           JOIN users u ON u.id = c.owner_id
           WHERE m.user_id = $1
             AND NOT EXISTS (SELECT 1 FROM deletion_requests dr
                              WHERE dr.user_id = u.id
                                AND dr.canceled_at IS NULL)
           ORDER BY u.name, u.id`,
    values: [viewer.id],
  });
  return result.rows as Person[];
}
