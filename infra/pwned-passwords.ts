import { createHash } from "node:crypto";

/**
 * Pergunta ao Have I Been Pwned se a senha já apareceu num vazamento, por
 * k-anonimato: sai só o começo (5 caracteres) do SHA-1, e a comparação do
 * resto acontece aqui. O `Add-Padding` faz toda resposta ter o mesmo tamanho.
 *
 * `PWNED_PASSWORDS_URL` só existe para o `npm test`, que aponta o `next dev`
 * para um serviço de mentira. Em produção vale o endereço de verdade.
 */
const DEFAULT_URL = "https://api.pwnedpasswords.com/range/";
const TIMEOUT_MS = 3000;

type Options = {
  fetch?: typeof globalThis.fetch;
  baseUrl?: string;
  timeoutMs?: number;
};

/** O começo do hash, que sai, e o resto, que fica. */
function split(password: string): { prefix: string; suffix: string } {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  return { prefix: hash.slice(0, 5), suffix: hash.slice(5) };
}

/** A contagem do sufixo na resposta, 0 se não aparece; lança se mal formada. */
function countFor(body: string, suffix: string): number {
  for (const line of body.split(/\r?\n/)) {
    const [candidate, count] = line.trim().split(":");
    if (candidate?.toUpperCase() !== suffix) continue;
    if (!/^\d{1,12}$/.test(count ?? "")) throw new Error("Contagem inválida.");
    return Number(count);
  }
  return 0;
}

/**
 * true se vazou, false se não, e null quando não deu para saber (serviço fora,
 * lento ou resposta estranha). Nunca lança, e a senha nunca sai daqui.
 */
export async function isPasswordPwned(
  password: string,
  {
    fetch = globalThis.fetch,
    baseUrl = process.env.PWNED_PASSWORDS_URL || DEFAULT_URL,
    timeoutMs = TIMEOUT_MS,
  }: Options = {},
): Promise<boolean | null> {
  const { prefix, suffix } = split(password);
  try {
    const response = await fetch(`${baseUrl}${prefix}`, {
      headers: { "Add-Padding": "true", "User-Agent": "Quintal" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!response.ok) return null;
    return countFor(await response.text(), suffix) > 0;
  } catch {
    return null;
  }
}
