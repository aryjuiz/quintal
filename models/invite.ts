import { createHash, randomBytes } from "node:crypto";
import database from "infra/database";
import { NotFoundError } from "infra/errors";
import { consumeRateLimit } from "models/rate-limit";
import type { Viewer } from "models/session";

/**
 * Convites de uso único. Decisões da pessoa dona: valem 7 dias; a cota
 * (`users.invite_quota`) conta só os convites usados; o admin não tem cota;
 * até a M3, só o admin convida. A M3 liga `membersCanInvite`.
 */
export const INVITE_DAYS = 7;
export type InviteRules = { membersCanInvite: boolean };
export const INVITE_RULES: InviteRules = { membersCanInvite: false };

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CREATE_LIMIT = { windowSeconds: 60 * 60, max: 20 };

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Quem pode gerar convites agora. */
export function canInvite(
  viewer: Viewer,
  rules: InviteRules = INVITE_RULES,
): boolean {
  return viewer.role === "admin" || rules.membersCanInvite;
}

/**
 * O convite `i` ainda abre uma conta: não foi usado nem cancelado, não
 * venceu, e quem convidou ainda pode convidar (admin, ou membro com convites
 * abertos e cota sobrando). $2 é `membersCanInvite`.
 */
const VALID = `
  i.used_at IS NULL AND i.canceled_at IS NULL AND i.expires_at > now()
  AND EXISTS (
    SELECT 1 FROM users u
     WHERE u.id = i.created_by
       AND (u.role = 'admin'
            OR ($2::boolean AND (SELECT count(*) FROM users x
                                  WHERE x.invited_by = u.id) < u.invite_quota))
  )`;

/** Gera um convite e devolve o token: ele só existe aqui, nunca no banco. */
export async function createInvite(
  viewer: Viewer,
  {
    now = new Date(),
    rules = INVITE_RULES,
  }: { now?: Date; rules?: InviteRules } = {},
): Promise<{ id: string; token: string; expiresAt: Date }> {
  if (!canInvite(viewer, rules)) throw new NotFoundError();
  await consumeRateLimit(`invite:${viewer.id}`, CREATE_LIMIT, now);
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + INVITE_DAYS * 86_400_000);
  const result = await database.query<{ id: string }>({
    text: `INSERT INTO invites (token_hash, created_by, created_at, expires_at)
           VALUES ($1, $2, $3, $4) RETURNING id`,
    values: [hashToken(token), viewer.id, now, expiresAt],
  });
  return { id: result.rows[0].id, token, expiresAt };
}

/** O convite vale? Devolve só o nome de quem convidou, para a página. */
export async function findValidInvite(
  token: string,
  rules: InviteRules = INVITE_RULES,
): Promise<{ inviterName: string } | null> {
  if (!TOKEN.test(token)) return null;
  const result = await database.query<{ name: string }>({
    text: `SELECT u.name FROM invites i JOIN users u ON u.id = i.created_by
            WHERE i.token_hash = $1 AND ${VALID}`,
    values: [hashToken(token), rules.membersCanInvite],
  });
  const row = result.rows[0];
  return row ? { inviterName: row.name } : null;
}

/**
 * Gasta o convite num comando só: entre dois cadastros com o mesmo link, o
 * segundo encontra `used_at` preenchido e não leva nada.
 */
export async function consumeInvite(
  token: string,
  rules: InviteRules = INVITE_RULES,
): Promise<{ id: string; createdBy: string } | null> {
  if (!TOKEN.test(token)) return null;
  const result = await database.query<{ id: string; createdBy: string }>({
    text: `UPDATE invites i SET used_at = now()
            WHERE i.token_hash = $1 AND ${VALID}
        RETURNING i.id, i.created_by AS "createdBy"`,
    values: [hashToken(token), rules.membersCanInvite],
  });
  return result.rows[0] ?? null;
}

/** Liga o convite gasto à conta que ele abriu. */
export async function markInviteUsed(
  token: string,
  userId: string,
): Promise<void> {
  if (!TOKEN.test(token)) return;
  await database.query({
    text: `UPDATE invites SET used_by = $2
            WHERE token_hash = $1 AND used_at IS NOT NULL AND used_by IS NULL`,
    values: [hashToken(token), userId],
  });
}

export type InviteList = {
  pending: { id: string; createdAt: Date; expiresAt: Date }[];
  used: { id: string; name: string; usedAt: Date }[];
};

/** Os meus convites: os que ainda valem e os que viraram conta. */
export async function listInvites(viewer: Viewer): Promise<InviteList> {
  const result = await database.query<{
    id: string;
    created_at: Date;
    expires_at: Date;
    used_at: Date | null;
    name: string | null;
  }>({
    text: `SELECT i.id, i.created_at, i.expires_at, i.used_at, u.name
             FROM invites i LEFT JOIN users u ON u.id = i.used_by
            WHERE i.created_by = $1
              AND ((i.used_at IS NULL AND i.canceled_at IS NULL
                    AND i.expires_at > now())
                   OR i.used_by IS NOT NULL)
            ORDER BY coalesce(i.used_at, i.created_at) DESC, i.id`,
    values: [viewer.id],
  });
  const list: InviteList = { pending: [], used: [] };
  for (const row of result.rows) {
    if (row.used_at) {
      list.used.push({ id: row.id, name: row.name ?? "", usedAt: row.used_at });
    } else {
      list.pending.push({
        id: row.id,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
      });
    }
  }
  return list;
}

/** Cancela um convite meu que ainda não foi usado; qualquer outro é 404. */
export async function cancelInvite(viewer: Viewer, id: string): Promise<void> {
  if (!UUID.test(id)) throw new NotFoundError();
  const result = await database.query({
    text: `UPDATE invites SET canceled_at = now()
            WHERE id = $1 AND created_by = $2
              AND used_at IS NULL AND canceled_at IS NULL`,
    values: [id, viewer.id],
  });
  if (result.rowCount === 0) throw new NotFoundError();
}
