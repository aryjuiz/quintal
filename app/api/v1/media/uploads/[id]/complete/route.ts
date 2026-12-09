import { withErrorHandling } from "infra/controller";
import { UnauthorizedError } from "infra/errors";
import { missingConsents } from "models/consent";
import { completeUpload } from "models/media";
import { getViewer } from "models/session";

// Uma foto de 48 MP leva alguns segundos para processar.
export const maxDuration = 60;

type Context = { params: Promise<{ id: string }> };

export const POST = withErrorHandling(
  async (_request: Request, { params }: Context) => {
    const viewer = await getViewer();
    if (!viewer || (await missingConsents(viewer.id)).length > 0) {
      throw new UnauthorizedError();
    }
    const media = await completeUpload(viewer, (await params).id);
    return Response.json(media, {
      headers: { "Cache-Control": "private, no-store" },
    });
  },
);
