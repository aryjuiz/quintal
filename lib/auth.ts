import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { getPool } from "infra/database";
import { sendEmail } from "infra/email";
import { logger } from "infra/logger";
import { adminEmail, canReceiveMagicLink, normalizeEmail } from "models/access";
import { authRateLimitStorage } from "models/rate-limit";

const MAGIC_LINK_PATH = "/sign-in/magic-link";

function magicLinkText(url: string): string {
  return `Olá!

Use este link para entrar no Quintal. Ele vale por 15 minutos e só funciona uma vez:

${url}

Se não foi você que pediu, é só ignorar este e-mail.
`;
}

/** Tira e-mails e endereços das mensagens do Better Auth antes de registrar. */
function sanitize(message: string): string {
  return message
    .replace(/\S+@\S+/g, "[redigido]")
    .replace(/https?:\/\/\S+/g, "[redigido]");
}

export const auth = betterAuth({
  database: getPool(),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  telemetry: { enabled: false },
  // O perfil muda só por updateProfile, que valida nome, título e bio.
  disabledPaths: ["/update-user"],
  logger: {
    log(level, message, ...args: unknown[]) {
      const fields = { source: "better-auth", detail: sanitize(message) };
      // O logger guarda só nome e código do erro, nunca a mensagem.
      const error = args.find((arg) => arg instanceof Error) ?? args[0];
      if (level === "error") logger.error("auth.error", error, fields);
      else if (level === "warn") logger.warn("auth.warn", fields);
      else logger.info("auth.info", fields);
    },
  },
  user: {
    modelName: "users",
    fields: {
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "member" },
    },
  },
  session: {
    modelName: "sessions",
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    fields: {
      userId: "user_id",
      expiresAt: "expires_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  account: {
    modelName: "accounts",
    fields: {
      userId: "user_id",
      accountId: "account_id",
      providerId: "provider_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  verification: {
    modelName: "verifications",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: { [MAGIC_LINK_PATH]: { window: 60, max: 3 } },
    customStorage: authRateLimitStorage,
  },
  advanced: {
    cookiePrefix: "quintal",
    ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
  },
  hooks: {
    // Normaliza o e-mail na borda, antes da validação do corpo e de gravar o
    // pedido: "Ana@Ex.com " e "ana@ex.com" são a mesma pessoa.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== MAGIC_LINK_PATH) return;
      const email: unknown = ctx.body?.email;
      if (typeof email !== "string") return;
      return {
        context: { body: { ...ctx.body, email: normalizeEmail(email) } },
      };
    }),
  },
  databaseHooks: {
    user: {
      create: {
        // Segunda barreira do cadastro fechado. O nome que o pedido do link
        // traz é descartado: ele só nasce nas boas-vindas (acceptWelcome),
        // que valida de 1 a 60 caracteres.
        async before(user) {
          const email = normalizeEmail(user.email);
          if (!(await canReceiveMagicLink(email))) return false;
          const role = email === adminEmail() ? "admin" : "member";
          return { data: { ...user, email, role, name: "" } };
        },
      },
    },
  },
  plugins: [
    magicLink({
      expiresIn: 900,
      async sendMagicLink({ email, url, token }, ctx) {
        if (!(await canReceiveMagicLink(email))) {
          // Mesma resposta para quem não tem acesso, e sem guardar o e-mail.
          // Depende de storeToken "plain" (o padrão); um teste protege isso.
          await ctx?.context.internalAdapter.deleteVerificationByIdentifier(
            `magic-link:${token}`,
          );
          return;
        }
        await sendEmail({
          to: email,
          subject: "Seu link para entrar no Quintal",
          text: magicLinkText(url),
        });
      },
    }),
    nextCookies(),
  ],
});
