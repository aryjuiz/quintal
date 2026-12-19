import { createLocalStorage } from "infra/storage/local";
import { createR2Storage } from "infra/storage/r2";

export type Storage = {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  head(key: string): Promise<{ size: number; contentType: string } | null>;
  /** Ignora chave que não existe. */
  delete(keys: string[]): Promise<void>;
  deletePrefix(prefix: string): Promise<number>;
  presignPut(
    key: string,
    opts: { contentType: string; size: number; expiresIn: number },
  ): Promise<string>;
  presignGet(
    key: string,
    opts: { expiresIn: number; contentType: string },
  ): Promise<string>;
  /**
   * Origem a liberar na CSP; null no local (mesma origem). O `proxy.ts` usa
   * `storageOrigin` (em `infra/storage/origin`), que dá o mesmo valor sem lançar.
   */
  origin(): string | null;
};

type Env = Record<string, string | undefined>;

const R2_VARIABLES = [
  "R2_PHOTOS_ENDPOINT",
  "R2_PHOTOS_BUCKET",
  "R2_PHOTOS_ACCESS_KEY_ID",
  "R2_PHOTOS_SECRET_ACCESS_KEY",
] as const;

/**
 * O driver vem de STORAGE_DRIVER (`r2` ou `local`). Um erro de configuração
 * diz só o nome da variável que falta, nunca o valor de nenhuma.
 */
export function getStorage(env: Env = process.env): Storage {
  const driver = env.STORAGE_DRIVER;
  if (driver === "local") {
    if (env.NODE_ENV === "production") {
      throw new Error(
        "STORAGE_DRIVER=local não é permitido em produção (use r2). Confira as variáveis da Vercel.",
      );
    }
    const secret = env.STORAGE_LOCAL_SECRET;
    const baseUrl = env.BETTER_AUTH_URL;
    if (!secret) throw new Error("STORAGE_LOCAL_SECRET não definida.");
    if (!baseUrl) throw new Error("BETTER_AUTH_URL não definida.");
    return createLocalStorage({ baseUrl, secret });
  }
  if (driver === "r2") {
    const missing = R2_VARIABLES.filter((name) => !env[name]);
    if (missing.length > 0) {
      throw new Error(
        `Variáveis do R2 não definidas: ${missing.join(", ")}. Confira as variáveis da Vercel.`,
      );
    }
    // Só https://<host>, sem caminho: o erro comum é colar o nome do bucket no fim.
    if (!/^https:\/\/[^\s/?#]+\/?$/.test(env.R2_PHOTOS_ENDPOINT!)) {
      throw new Error(
        "R2_PHOTOS_ENDPOINT fora do formato https://<ACCOUNT_ID>.r2.cloudflarestorage.com (sem caminho nem o nome do bucket no fim).",
      );
    }
    return createR2Storage({
      endpoint: env.R2_PHOTOS_ENDPOINT!,
      bucket: env.R2_PHOTOS_BUCKET!,
      accessKeyId: env.R2_PHOTOS_ACCESS_KEY_ID!,
      secretAccessKey: env.R2_PHOTOS_SECRET_ACCESS_KEY!,
    });
  }
  throw new Error(
    "STORAGE_DRIVER não definida ou inválida (use r2 ou local). Confira o .env.development ou as variáveis da Vercel.",
  );
}
