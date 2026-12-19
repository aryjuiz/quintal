import { withErrorHandling } from "infra/controller";
import { UnauthorizedError, ValidationError } from "infra/errors";
import { missingConsents } from "models/consent";
import { getViewer, type Viewer } from "models/session";

/**
 * O PUT das rotas de foto de perfil e capa: `{ mediaId: string | null }` → 204.
 * Sem sessão ou sem consentimento, 401.
 */
export function putPhotoRoute(
  apply: (viewer: Viewer, mediaId: string | null) => Promise<void>,
) {
  return withErrorHandling(async (request: Request) => {
    const viewer = await getViewer();
    if (!viewer || (await missingConsents(viewer.id)).length > 0) {
      throw new UnauthorizedError();
    }
    const body: unknown = await request.json().catch(() => null);
    const mediaId = (body as { mediaId?: unknown } | null)?.mediaId;
    if (
      body === null ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      (mediaId !== null && typeof mediaId !== "string")
    ) {
      throw new ValidationError({ message: "Pedido inválido." });
    }
    await apply(viewer, mediaId);
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "private, no-store" },
    });
  });
}
