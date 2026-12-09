import { withErrorHandling } from "infra/controller";
import { NotFoundError } from "infra/errors";
import type { MediaVariant } from "lib/media";
import { missingConsents } from "models/consent";
import { signedMediaUrl } from "models/media";
import { getViewer } from "models/session";

type Context = { params: Promise<{ id: string; variant: string }> };

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * A permissão é conferida a cada pedido; quem pode ver recebe um 302 para a URL
 * assinada, curta. Sem sessão, sem permissão ou foto que não existe: o mesmo 404.
 */
const handler = withErrorHandling(async (_request: Request, ctx: Context) => {
  const viewer = await getViewer();
  if (!viewer || (await missingConsents(viewer.id)).length > 0) {
    throw new NotFoundError();
  }
  const { id, variant } = await ctx.params;
  const url = await signedMediaUrl(viewer, id, variant as MediaVariant);
  return new Response(null, {
    status: 302,
    headers: { ...NO_STORE, Location: url },
  });
});

export const GET = async (request: Request, ctx: Context) => {
  const response = await handler(request, ctx);
  if (response.status === 404) {
    response.headers.set("Cache-Control", NO_STORE["Cache-Control"]);
  }
  return response;
};
