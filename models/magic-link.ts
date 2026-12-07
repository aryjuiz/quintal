import { sendEmail } from "infra/email";
import { logger } from "infra/logger";

function magicLinkText(url: string): string {
  return `Olá!

Use este link para entrar no Quintal. Ele vale por 15 minutos e só funciona uma vez:

${url}

Se não foi você que pediu, é só ignorar este e-mail.
`;
}

/**
 * Manda o link mágico e nunca lança: uma falha do provedor fica só no log
 * (sem e-mail nem URL), para a resposta de quem tem conta não diferir da de
 * quem não tem.
 */
export async function deliverMagicLink(
  email: string,
  url: string,
): Promise<void> {
  try {
    await sendEmail({
      to: email,
      subject: "Seu link para entrar no Quintal",
      text: magicLinkText(url),
    });
  } catch (error) {
    logger.error("auth.magic_link.send_failed", error);
  }
}
