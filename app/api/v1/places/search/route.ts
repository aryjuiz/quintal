import { withErrorHandling } from "infra/controller";
import { UnauthorizedError, ValidationError } from "infra/errors";
import type { PlacePrecision } from "lib/place";
import { missingConsents } from "models/consent";
import { searchPlaces } from "models/place";
import { getViewer } from "models/session";

/**
 * Busca de lugares do composer. O termo vem no corpo (POST), nunca na URL. Sem
 * sessão ou sem todos os consentimentos: 401, nunca um redirect.
 */
export const POST = withErrorHandling(async (request: Request) => {
  const viewer = await getViewer();
  if (!viewer || (await missingConsents(viewer.id)).length > 0) {
    throw new UnauthorizedError();
  }
  const body: unknown = await request.json().catch(() => null);
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError({ message: "Pedido inválido." });
  }
  const { q, precision } = body as { q?: unknown; precision?: unknown };
  const results = await searchPlaces(
    viewer,
    q as string,
    precision as PlacePrecision,
  );
  return Response.json(
    { results },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
