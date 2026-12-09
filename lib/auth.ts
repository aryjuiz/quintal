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
import {
  accountLimitKey,
  PASSWORD_MAX,
  PASSWORD_MIN,
  rejectPwnedPassword,
} from "lib/password";
import { adminEmail, canReceiveMagicLink, normalizeEmail } from "models/access";
import { consumeInvite, findValidInvite, markInviteUsed } from "models/invite";
import { deliverMagicLink } from "models/magic-link";
import { deliverPasswordReset } from "models/password";
import { authRateLimitStorage, consumeAuthRateLimit } from "models/rate-limit";

const MAGIC_LINK_PATH = "/sign-in/magic-link";
const PASSKEY_REGISTER_OPTIONS_PATH = "/passkey/generate-register-options";
const PASSKEY_VERIFY_REGISTRATION_PATH = "/passkey/verify-registration";
const PASSWORD_SIGN_IN_PATH = "/sign-in/email";
const PASSWORD_RESET_REQUEST_PATH = "/request-password-reset";
const CHANGE_PASSWORD_PATH = "/change-password";
const SIGN_UP_PATH = "/sign-up/email";
/**
 * Rotas que gravam uma senha nova: passam pela lista de vazadas. A primeira
 * senha (/set-password) só é chamada pelo servidor, que não passa por este
 * gancho: a rota /api/v1/me/password confere por conta própria.
 */
const NEW_PASSWORD_PATHS = [CHANGE_PASSWORD_PATH, "/reset-password"];

/**
 * Limites por conta (além do por IP do Better Auth), com o e-mail em HMAC na
 * chave. Travar a conta de alguém não a tranca: link e passkey seguem.
 */
const ACCOUNT_LIMITS = {
  [PASSWORD_SIGN_IN_PATH]: {
    scope: "password-sign-in",
    rule: { window: 15 * 60, max: 10 },
  },
  [PASSWORD_RESET_REQUEST_PATH]: {
    scope: "password-reset",
    rule: { window: 60 * 60, max: 3 },
  },
} as const;

/** O token de convite que o cadastro traz no corpo, ou null. */
function inviteTokenOf(body: unknown): string | null {
  const token = (body as { inviteToken?: unknown } | undefined)?.inviteToken;
  return typeof token === "string" ? token : null;
}

/** Normaliza o e-mail do corpo; null se não houver um. */
function bodyEmail(body: unknown): string | null {
  const email = (body as { email?: unknown } | undefined)?.email;
  return typeof email === "string" ? normalizeEmail(email) : null;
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
      // Quem convidou: só o gancho de cadastro escreve, a partir do convite.
      invitedBy: {
        type: "string",
        input: false,
        required: false,
        fieldName: "invited_by",
      },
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
  // O cadastro por e-mail e senha só abre com convite (gancho `before` e
  // databaseHooks abaixo); sem convite, 404.
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      // Depois da resposta, como o link mágico: o tempo do provedor não conta
      // quem tem conta.
      after(() => deliverPasswordReset(user.email, url));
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
      [PASSWORD_SIGN_IN_PATH]: { window: 60, max: 5 },
      [PASSWORD_RESET_REQUEST_PATH]: { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
      [CHANGE_PASSWORD_PATH]: { window: 60, max: 5 },
      [SIGN_UP_PATH]: { window: 60, max: 5 },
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
      // Cadastro só com convite válido. Aqui o convite é conferido (e a senha
      // passa pela lista de vazadas); quem gasta o convite é o databaseHook,
      // na hora de criar a conta, para dois cadastros não levarem o mesmo.
      if (ctx.path === SIGN_UP_PATH) {
        const token = inviteTokenOf(ctx.body);
        if (!token || !(await findValidInvite(token))) {
          throw new APIError("NOT_FOUND", {
            code: "INVITE_INVALID",
            message: "Este convite não vale mais.",
          });
        }
        await rejectPwnedPassword(ctx.body?.password);
        const email = bodyEmail(ctx.body);
        return email
          ? { context: { body: { ...ctx.body, email } } }
          : undefined;
      }
      if (ctx.path in ACCOUNT_LIMITS) {
        const email = bodyEmail(ctx.body);
        if (!email) return;
        const { scope, rule } =
          ACCOUNT_LIMITS[ctx.path as keyof typeof ACCOUNT_LIMITS];
        if (
          !(await consumeAuthRateLimit(accountLimitKey(scope, email), rule))
        ) {
          throw new APIError("TOO_MANY_REQUESTS", {
            message: "Muitas tentativas. Espere um pouco e tente de novo.",
          });
        }
        return { context: { body: { ...ctx.body, email } } };
      }
      if (NEW_PASSWORD_PATHS.includes(ctx.path)) {
        await rejectPwnedPassword(ctx.body?.newPassword);
        // Trocar a senha sempre encerra os outros aparelhos (decisão da
        // pessoa dona), peça o cliente ou não.
        if (ctx.path === CHANGE_PASSWORD_PATH) {
          return {
            context: { body: { ...ctx.body, revokeOtherSessions: true } },
          };
        }
        return;
      }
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
        // Segunda barreira do cadastro fechado: entra o ADMIN_EMAIL, quem já
        // tem conta (link mágico) ou quem traz convite. O nome que o pedido
        // traz é descartado: ele só nasce nas boas-vindas (acceptWelcome),
        // que valida de 1 a 60 caracteres.
        async before(user, ctx) {
          const email = normalizeEmail(user.email);
          const role = email === adminEmail() ? "admin" : "member";
          // Pelo convite: gasta o link num comando só e guarda quem convidou.
          if (ctx?.path === SIGN_UP_PATH) {
            const token = inviteTokenOf(ctx.body);
            const invite = token ? await consumeInvite(token) : null;
            if (!invite) return false;
            return {
              data: {
                ...user,
                email,
                role,
                name: "",
                invitedBy: invite.createdBy,
              },
            };
          }
          if (!(await canReceiveMagicLink(email))) return false;
          return { data: { ...user, email, role, name: "" } };
        },
        async after(user, ctx) {
          const token = ctx?.path === SIGN_UP_PATH && inviteTokenOf(ctx.body);
          if (token) await markInviteUsed(token, user.id);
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
