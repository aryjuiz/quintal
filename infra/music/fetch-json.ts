import { ServiceError } from "infra/errors";
import { logger } from "infra/logger";

export type MusicProvider = "itunes" | "deezer";

const TIMEOUT_MS = 4000;

type Reason = "timeout" | "network" | "status" | "body" | "shape";

/**
 * Registra a falha só com o provedor e o tipo de erro (nunca o termo, a URL
 * ou a resposta) e devolve o ServiceError que aciona a reserva.
 */
export function providerFailure(
  provider: MusicProvider,
  reason: Reason,
  status?: number,
): ServiceError {
  logger.warn("music.provider_failed", {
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
  provider: MusicProvider,
  url: URL,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url.toString(), {
      cache: "no-store",
      headers: { accept: "application/json" },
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
