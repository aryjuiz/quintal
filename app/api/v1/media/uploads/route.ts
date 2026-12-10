import { withErrorHandling } from "infra/controller";
import { UnauthorizedError, ValidationError } from "infra/errors";
import type { MediaPurpose } from "lib/media";
import { missingConsents } from "models/consent";
import { createUpload } from "models/media";
import { getViewer } from "models/session";

/**
 * Pede um ticket de upload: a foto sobe direto para o armazenamento por URL
 * pré-assinada e a conclusão a processa. Sem sessão ou sem consentimento: 401.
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
  const { purpose, type, size } = body as Record<string, unknown>;
  if (typeof purpose !== "string" || typeof type !== "string") {
    throw new ValidationError({ message: "Pedido inválido." });
  }
  const ticket = await createUpload(viewer, {
    purpose: purpose as MediaPurpose,
    type,
    size: size as number,
  });
  return Response.json(ticket, {
    status: 201,
    headers: { "Cache-Control": "private, no-store" },
  });
});
