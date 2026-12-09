import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { after } from "next/server";
import { getPool } from "infra/database";
import { logger } from "infra/logger";
import { passkeyOptions } from "lib/passkey";
import { normalizePasskeyName, PASSKEY_NAME_MAX } from "lib/passkey-name";
import { adminEmail, canReceiveMagicLink, normalizeEmail } from "models/access";
import { deliverMagicLink } from "models/magic-link";
import { authRateLimitStorage } from "models/rate-limit";

const MAGIC_LINK_PATH = "/sign-in/magic-link";
const PASSKEY_REGISTER_OPTIONS_PATH = "/passkey/generate-register-options";
const PASSKEY_VERIFY_REGISTRATION_PATH = "/passkey/verify-registration";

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
  // O perfil muda só por updateProfile, que valida nome, título e bio. O nome
  // da passkey é escolhido ao criar; trocar é apagar e criar de novo.
  disabledPaths: ["/update-user", "/passkey/update-passkey"],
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
    customRules: {
      [MAGIC_LINK_PATH]: { window: 60, max: 3 },
      // Por IP e por rota. Cabe o autofill de /entrar, o botão e o cadastro.
      "/passkey/*": { window: 60, max: 10 },
    },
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
      if (ctx.path === MAGIC_LINK_PATH) {
        const email: unknown = ctx.body?.email;
        if (typeof email !== "string") return;
        return {
          context: { body: { ...ctx.body, email: normalizeEmail(email) } },
        };
      }
      // O hook mescla o contexto sem apagar chaves (undefined não conta), e o
      // plugin trata "" como ausente. Por isso os vazios abaixo.
      //
      // O `name` da URL viraria a conta que o aparelho mostra, no lugar do
      // e-mail: sai daqui, e o nome da passkey vai só no corpo da verificação.
      if (ctx.path === PASSKEY_REGISTER_OPTIONS_PATH && ctx.query?.name) {
        return { context: { query: { ...ctx.query, name: "" } } };
      }
      if (ctx.path === PASSKEY_VERIFY_REGISTRATION_PATH) {
        const result = normalizePasskeyName(ctx.body?.name);
        if (!result.ok) {
          throw new APIError("BAD_REQUEST", {
            message: `O nome da passkey tem até ${PASSKEY_NAME_MAX} caracteres.`,
          });
        }
        return {
          context: { body: { ...ctx.body, name: result.name ?? "" } },
        };
      }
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
        // Depois da resposta: nem o tempo do provedor nem uma falha dele
        // mudam o que volta para quem pediu.
        after(() => deliverMagicLink(email, url));
      },
    }),
    passkey(passkeyOptions),
    nextCookies(),
  ],
});
