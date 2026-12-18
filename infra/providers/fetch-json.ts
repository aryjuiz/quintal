import { ServiceError } from "infra/errors";
import { logger } from "infra/logger";

export type Provider = "itunes" | "deezer" | "openlibrary" | "tmdb" | "photon";

const TIMEOUT_MS = 4000;
const APP = "Quintal/0.1";

/**
 * O User-Agent de cada pedido. O Open Library pede o nome do app e um contato
 * (e dá limites maiores a quem se identifica): vai o PRIVACY_CONTACT_EMAIL, lido
 * só no servidor, e sem ele o pedido segue sem contato. Os outros provedores
 * não recebem o e-mail; no TMDB, a chave já identifica o Quintal.
 */
function userAgent(provider: Provider): string {
  const contact = process.env.PRIVACY_CONTACT_EMAIL?.trim();
  return provider === "openlibrary" && contact
    ? `${APP} (diario pessoal; ${contact})`
    : `${APP} (diario pessoal)`;
}

type Reason = "timeout" | "network" | "status" | "body" | "shape" | "config";

/**
 * Registra a falha só com o provedor e o tipo de erro (nunca o termo, a URL
 * ou a resposta) e devolve o ServiceError que aciona a reserva.
 */
export function providerFailure(
  provider: Provider,
  reason: Reason,
  status?: number,
): ServiceError {
  logger.warn("provider.failed", {
    provider,
    reason,
    ...(status === undefined ? {} : { status }),
  });
  return new ServiceError();
}

/**
 * GET com prazo de 4 s, sem cache do Next (o termo é da pessoa). Erro de rede,
 * prazo estourado, status fora de 2xx e corpo vazio ou quebrado (o iTunes
 * responde assim quando passa do limite) viram ServiceError.
 */
export async function fetchProviderJson(
  provider: Provider,
  url: URL,
  fetchImpl: typeof fetch,
  headers: Record<string, string> = {},
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url.toString(), {
      cache: "no-store",
      headers: {
        accept: "application/json",
        "user-agent": userAgent(provider),
        ...headers,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw providerFailure(provider, timedOut ? "timeout" : "network");
  }
  if (!response.ok) throw providerFailure(provider, "status", response.status);
  try {
    return await response.json();
  } catch {
    throw providerFailure(provider, "body");
  }
}

/** Um texto não vazio, ou null. */
export function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}
