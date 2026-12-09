import { createHmac } from "node:crypto";
import { APIError } from "better-auth/api";
import { logger } from "infra/logger";
import { isPasswordPwned } from "infra/pwned-passwords";
import { PASSWORD_MAX, PASSWORD_MIN } from "lib/password-rules";

export { PASSWORD_MAX, PASSWORD_MIN } from "lib/password-rules";

/** Uma sessão "recente" para criar senha: a mesma régua da passkey. */
export const FRESH_SESSION_SECONDS = 60 * 60 * 24;

/**
 * Chave de limite por conta sem guardar o e-mail: HMAC com o segredo do
 * Better Auth, então a linha em `auth_rate_limits` não revela quem tentou.
 */
export function accountLimitKey(scope: string, email: string): string {
  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  const digest = createHmac("sha256", secret).update(email).digest("hex");
  return `${scope}:${digest.slice(0, 32)}`;
}

/**
 * Recusa senha vazada. Fora do tamanho, deixa a rota responder com o erro de
 * tamanho (e não gasta a consulta). Com o serviço fora do ar, aceita e só
 * registra o aviso, sem a senha: foi a escolha da pessoa dona.
 */
export async function rejectPwnedPassword(
  password: unknown,
  check: typeof isPasswordPwned = isPasswordPwned,
): Promise<void> {
  if (typeof password !== "string") return;
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return;
  const pwned = await check(password);
  if (pwned === null) {
    logger.warn("auth.password.pwned_check_unavailable");
    return;
  }
  if (pwned) {
    throw new APIError("BAD_REQUEST", {
      code: "PASSWORD_COMPROMISED",
      message: "Essa senha já apareceu num vazamento. Escolha outra.",
    });
  }
}
