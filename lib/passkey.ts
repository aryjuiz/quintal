import { getAuthenticatorName, type passkey } from "@better-auth/passkey";
// Caminho relativo: tests/fixtures/passkey-rp-probe.mts roda este arquivo com
// o tsx, que não entende o baseUrl (obstáculo 2 do CLAUDE.md).
import { DEFAULT_PASSKEY_NAME } from "./passkey-name";

/**
 * Opções do plugin de passkey. Sem `rpID` nem `origin` de propósito: o plugin
 * tira os dois do `baseURL`. Em produção ele é o BETTER_AUTH_URL; no preview,
 * sem a variável, o handler do Better Auth monta o `baseURL` com a origem de
 * cada visita (nunca com `x-forwarded-host`, que o cliente escolhe). Testado
 * em tests/integration/api/auth/passkey-rp.test.ts.
 */
export const passkeyOptions = {
  rpName: "Quintal",
  // `requireSession` fica no padrão (true): só quem já entrou cria passkey,
  // e nenhum caminho de passkey cria usuário.
  registration: {
    // Sem nome vindo do aparelho, usa o do gerenciador de senhas (pelo AAGUID).
    afterVerification: ({ verification }) => ({
      name:
        getAuthenticatorName(verification.registrationInfo?.aaguid) ??
        DEFAULT_PASSKEY_NAME,
    }),
  },
  schema: {
    passkey: {
      modelName: "passkeys",
      fields: {
        userId: "user_id",
        publicKey: "public_key",
        credentialID: "credential_id",
        deviceType: "device_type",
        backedUp: "backed_up",
        createdAt: "created_at",
      },
    },
  },
} satisfies Parameters<typeof passkey>[0];
