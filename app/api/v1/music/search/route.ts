import { withErrorHandling } from "infra/controller";
import { UnauthorizedError, ValidationError } from "infra/errors";
import { missingConsents } from "models/consent";
import { searchSongs } from "models/music";
import { getViewer } from "models/session";

/**
 * Busca de músicas do seletor do composer. O termo vem no corpo (POST), nunca
 * na URL. Sem sessão ou sem todos os consentimentos: 401, nunca um redirect
 * (quem chama é o fetch do seletor).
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
  const results = await searchSongs(
    viewer,
    (body as { q?: unknown }).q as string,
  );
  return Response.json(
    { results },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
