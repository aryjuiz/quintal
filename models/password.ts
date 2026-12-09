import database from "infra/database";
import { sendEmail } from "infra/email";
import { logger } from "infra/logger";
import type { Viewer } from "models/session";

/** A pessoa já tem senha? Só o sim ou não: o hash nunca sai do banco. */
export async function hasPassword(viewer: Viewer): Promise<boolean> {
  const result = await database.query({
    text: `SELECT 1 FROM accounts
            WHERE user_id = $1 AND provider_id = 'credential'
              AND password IS NOT NULL
            LIMIT 1`,
    values: [viewer.id],
  });
  return (result.rowCount ?? 0) > 0;
}

function resetText(url: string): string {
  return `Olá!

Use este link para escolher uma senha nova no Quintal. Ele vale por 1 hora e só funciona uma vez:

${url}

Ao trocar a senha, os outros aparelhos saem da conta. Se não foi você que pediu, é só ignorar este e-mail: sua senha continua a mesma.
`;
}

/**
 * Manda o link de senha nova e nunca lança: uma falha do provedor fica só no
 * log (sem e-mail nem URL), para a resposta não contar quem tem conta.
 */
export async function deliverPasswordReset(
  email: string,
  url: string,
): Promise<void> {
  try {
    await sendEmail({
      to: email,
      subject: "Sua senha nova no Quintal",
      text: resetText(url),
    });
  } catch (error) {
    logger.error("auth.password_reset.send_failed", error);
  }
}
