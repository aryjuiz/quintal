import database from "infra/database";
import { sendEmail } from "infra/email";
import { logger } from "infra/logger";
import { DEFAULT_TZ } from "lib/dates";
import { recordAuditEvent } from "models/audit";
import type { Viewer } from "models/session";
import { deleteOrphanManualItems } from "models/taste";

export const GRACE_DAYS = 7;
/** Momentos excluídos ficam restauráveis por este tempo, depois somem. */
export const PURGE_AFTER_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const CONFIRMATION_WORD = "excluir";

/**
 * A palavra que a pessoa digitou confirma? Sem espaços nas pontas e sem
 * diferença de maiúsculas: o teclado do celular costuma pôr "Excluir".
 */
export function isDeletionConfirmed(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.trim().toLowerCase() === CONFIRMATION_WORD
  );
}

/** Dias inteiros até a data, arredondando para cima e nunca menos de 1. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  return Math.max(1, Math.ceil((date.getTime() - now.getTime()) / DAY_MS));
}

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: DEFAULT_TZ,
  }).format(date);

function deletionNoticeText(scheduledFor: Date): string {
  return `Olá!

Recebemos seu pedido para excluir sua conta no Quintal. Sua conta e tudo o que você escreveu serão apagados a partir de ${formatDate(scheduledFor)}.

Até lá, é só entrar de novo e tocar em Cancelar exclusão.

Se não foi você que pediu, entre e cancele a exclusão.
`;
}

/**
 * Avisa por e-mail e nunca lança: uma falha do provedor fica só no log (sem
 * e-mail), e o pedido de exclusão vale do mesmo jeito.
 */
export async function deliverDeletionNotice(
  email: string,
  scheduledFor: Date,
): Promise<void> {
  try {
    await sendEmail({
      to: email,
      subject: `Sua conta no Quintal será excluída em ${GRACE_DAYS} dias`,
      text: deletionNoticeText(scheduledFor),
    });
  } catch (error) {
    logger.error("account.deletion_notice.send_failed", error);
  }
}

/**
 * Marca a exclusão para daqui a GRACE_DAYS (ou reabre um pedido cancelado),
 * encerra todas as sessões da pessoa e avisa por e-mail.
 */
export async function requestDeletion(
  viewer: Viewer,
  now: Date = new Date(),
): Promise<{ scheduledFor: Date }> {
  const scheduledFor = new Date(now.getTime() + GRACE_DAYS * DAY_MS);
  await database.withTransaction(async (client) => {
    await client.query({
      text: `INSERT INTO deletion_requests (user_id, requested_at, scheduled_for)
             VALUES ($1, $2, $3)
             ON CONFLICT (user_id) DO UPDATE SET
               requested_at = EXCLUDED.requested_at,
               scheduled_for = EXCLUDED.scheduled_for,
               canceled_at = NULL`,
      values: [viewer.id, now, scheduledFor],
    });
    await client.query("DELETE FROM sessions WHERE user_id = $1", [viewer.id]);
    await recordAuditEvent(viewer.id, "deletion.requested", {}, client);
  });
  await deliverDeletionNotice(viewer.email, scheduledFor);
  return { scheduledFor };
}

/** Desfaz o pedido pendente. Sem pedido pendente, não muda nada. */
export async function cancelDeletion(viewer: Viewer): Promise<void> {
  await database.withTransaction(async (client) => {
    const result = await client.query(
      `UPDATE deletion_requests SET canceled_at = now()
       WHERE user_id = $1 AND canceled_at IS NULL`,
      [viewer.id],
    );
    if (result.rowCount) {
      await recordAuditEvent(viewer.id, "deletion.canceled", {}, client);
    }
  });
}

export async function getPendingDeletion(
  userId: string,
): Promise<{ scheduledFor: Date } | null> {
  const result = await database.query<{ scheduled_for: Date }>({
    text: `SELECT scheduled_for FROM deletion_requests
           WHERE user_id = $1 AND canceled_at IS NULL`,
    values: [userId],
  });
  const row = result.rows[0];
  return row ? { scheduledFor: row.scheduled_for } : null;
}

/**
 * Apaga as contas com pedido vencido e não cancelado. As tabelas com
 * `user_id` vão em cascata (passkeys inclusive); o que não tem chave
 * estrangeira sai aqui: links mágicos pendentes (guardam o e-mail), desafios
 * de cadastro de passkey não terminados (guardam o id e o e-mail em
 * `userData`), links de senha nova (guardam só o id) e limites de tentativa com o id na chave (`music:<id>`).
 * Devolve quantas contas saíram.
 */
export async function runDueDeletions(now: Date = new Date()): Promise<number> {
  return database.withTransaction(async (client) => {
    const due = await client.query<{ id: string; email: string }>({
      text: `SELECT u.id, u.email FROM deletion_requests d
             JOIN users u ON u.id = d.user_id
             WHERE d.canceled_at IS NULL AND d.scheduled_for <= $1
             FOR UPDATE OF d, u`,
      values: [now],
    });
    if (due.rowCount === 0) return 0;
    const ids = due.rows.map((row) => row.id);
    const emails = due.rows.map((row) => row.email);
    await client.query(
      `DELETE FROM verifications
       WHERE value = ANY($2)
          OR CASE WHEN pg_input_is_valid(value, 'jsonb')
                  THEN value::jsonb ->> 'email' = ANY($1)
                    OR value::jsonb -> 'userData' ->> 'id' = ANY($2) END`,
      [emails, ids],
    );
    await client.query(
      "DELETE FROM app_rate_limits WHERE split_part(key, ':', 2) = ANY($1)",
      [ids],
    );
    const deleted = await client.query("DELETE FROM users WHERE id = ANY($1)", [
      ids,
    ]);
    return deleted.rowCount ?? 0;
  });
}

/**
 * Apaga de vez os momentos excluídos há mais de PURGE_AFTER_DAYS e os livros
 * escritos à mão que só eles usavam.
 */
export async function purgeDeletedMoments(
  now: Date = new Date(),
): Promise<number> {
  return database.withTransaction(async (client) => {
    const result = await client.query({
      text: "DELETE FROM moments WHERE deleted_at IS NOT NULL AND deleted_at <= $1",
      values: [new Date(now.getTime() - PURGE_AFTER_DAYS * DAY_MS)],
    });
    await deleteOrphanManualItems(client, null);
    return result.rowCount ?? 0;
  });
}
