type Env = Record<string, string | undefined>;

/**
 * A origem do bucket de fotos, para a CSP: o 302 da foto e o PUT do upload vão
 * direto a ela. Roda em toda requisição (no `proxy.ts`), então nunca lança:
 * driver local, variável faltando ou URL que não é https dão null. Quem avisa
 * da configuração errada é o `getStorage`, nas rotas de mídia.
 */
export function storageOrigin(env: Env = process.env): string | null {
  if (env.STORAGE_DRIVER !== "r2" || !env.R2_PHOTOS_ENDPOINT) return null;
  try {
    const url = new URL(env.R2_PHOTOS_ENDPOINT);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}
