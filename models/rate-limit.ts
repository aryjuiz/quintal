import type { BetterAuthRateLimitStorage } from "better-auth";
import { getPool } from "infra/database";
import { RateLimitError } from "infra/errors";

type Rule = { window: number; max: number };

/** Idade a partir da qual uma linha some, maior que qualquer janela de regra. */
const PRUNE_AFTER_MS = 24 * 60 * 60 * 1000;

/**
 * Conta tentativas em `auth_rate_limits` num único comando atômico: abre uma
 * janela nova se a anterior passou, soma 1 se ainda cabe e não toca na linha
 * quando o limite já foi atingido (aí nenhuma linha volta).
 *
 * Antes, apaga as linhas mais velhas que PRUNE_AFTER_MS: a chave leva o IP,
 * inclusive de quem não tem conta, e ele não fica guardado para sempre. A
 * poda não usa a janela da regra que chegou: as regras do Better Auth têm
 * janelas diferentes (10 s nas rotas de login, 60 s no link mágico), e uma
 * requisição de janela curta apagaria o limite aberto de outra regra.
 */
async function consume(key: string, rule: Rule) {
  const now = Date.now();
  const windowInMs = rule.window * 1000;
  await getPool().query(
    "DELETE FROM auth_rate_limits WHERE last_request <= $1",
    [now - PRUNE_AFTER_MS],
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

/**
 * O mesmo limite, para chaves que não são IP + rota (por exemplo, por conta).
 * Vive em `auth_rate_limits` e some com a poda de 24 h.
 */
export async function consumeAuthRateLimit(
  key: string,
  rule: Rule,
): Promise<boolean> {
  return (await consume(key, rule)).allowed;
}

/**
 * Limite das rotas do próprio app (fora do Better Auth), em `app_rate_limits`.
 * Um comando atômico: a janela reinicia sozinha quando passa, e a contagem
 * segue subindo depois do máximo (quem insiste continua bloqueado até a
 * janela virar). Lança RateLimitError quando passa do máximo.
 */
export async function consumeRateLimit(
  key: string,
  limit: { windowSeconds: number; max: number },
  now: Date = new Date(),
): Promise<void> {
  const result = await getPool().query<{ count: number }>(
    `INSERT INTO app_rate_limits (key, window_started_at, count) VALUES ($1, $2, 1)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN app_rate_limits.window_started_at <= $2 - make_interval(secs => $3) THEN 1 ELSE app_rate_limits.count + 1 END,
       window_started_at = CASE WHEN app_rate_limits.window_started_at <= $2 - make_interval(secs => $3) THEN $2 ELSE app_rate_limits.window_started_at END
     RETURNING count`,
    [key, now, limit.windowSeconds],
  );
  if (result.rows[0].count > limit.max) throw new RateLimitError();
}
