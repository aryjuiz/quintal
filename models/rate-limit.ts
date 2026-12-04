import type { BetterAuthRateLimitStorage } from "better-auth";
import { getPool } from "infra/database";

type Rule = { window: number; max: number };

/**
 * Conta tentativas em `auth_rate_limits` num único comando atômico: abre uma
 * janela nova se a anterior passou, soma 1 se ainda cabe e não toca na linha
 * quando o limite já foi atingido (aí nenhuma linha volta).
 *
 * Antes, apaga as linhas cuja janela já passou: a chave leva o IP, inclusive
 * de quem não tem conta, e ele não fica guardado além do necessário. Todas as
 * regras de lib/auth.ts usam a mesma janela; uma regra com janela maior
 * pediria podar por regra.
 */
async function consume(key: string, rule: Rule) {
  const now = Date.now();
  const windowInMs = rule.window * 1000;
  await getPool().query(
    "DELETE FROM auth_rate_limits WHERE last_request <= $1",
    [now - windowInMs],
  );
  const counted = await getPool().query(
    `INSERT INTO auth_rate_limits (key, count, last_request)
     VALUES ($1, 1, $2)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE
         WHEN $2 - auth_rate_limits.last_request >= $3 THEN 1
         ELSE auth_rate_limits.count + 1
       END,
       last_request = $2
     WHERE $2 - auth_rate_limits.last_request >= $3
        OR auth_rate_limits.count < $4
     RETURNING count`,
    [key, now, windowInMs, rule.max],
  );
  if (counted.rowCount) return { allowed: true, retryAfter: null };

  const blocked = await getPool().query<{ last_request: string }>(
    "SELECT last_request FROM auth_rate_limits WHERE key = $1",
    [key],
  );
  const lastRequest = Number(blocked.rows[0]?.last_request ?? now);
  const retryAfter = Math.max(
    1,
    Math.ceil((lastRequest + windowInMs - now) / 1000),
  );
  return { allowed: false, retryAfter };
}

/** Limite de tentativas do Better Auth guardado no Postgres. */
export const authRateLimitStorage: BetterAuthRateLimitStorage = { consume };
