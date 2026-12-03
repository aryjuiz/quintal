import nodemailer from "nodemailer";
import { Resend } from "resend";
import { ServiceError } from "infra/errors";
import { logger } from "infra/logger";

export type EmailMessage = { to: string; subject: string; text: string };

async function sendWithResend(message: EmailMessage, from: string) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({ from, ...message });
  if (error) throw new Error(error.message);
}

async function sendWithSmtp(message: EmailMessage, from: string) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: false,
    ignoreTLS: true,
  });
  await transporter.sendMail({ from, ...message });
}

/** Resend em produção (com RESEND_API_KEY); SMTP (Mailpit) no desenvolvimento. */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "";
  const provider = process.env.RESEND_API_KEY ? "resend" : "smtp";
  try {
    if (provider === "resend") await sendWithResend(message, from);
    else await sendWithSmtp(message, from);
  } catch (cause) {
    logger.error("email.failed", cause, { provider });
    throw new ServiceError({
      message: "Não foi possível enviar o e-mail agora.",
      cause,
    });
  }
}
