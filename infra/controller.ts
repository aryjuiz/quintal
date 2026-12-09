import { AppError, InternalServerError } from "infra/errors";
import { logger } from "infra/logger";

// Ids nunca vão para o log: troca qualquer UUID do caminho por :id.
const UUID_SEGMENT =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export function withErrorHandling<C>(
  handler: (request: Request, context: C) => Promise<Response>,
): (request: Request, context: C) => Promise<Response> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        return Response.json(error.toJSON(), { status: error.statusCode });
      }
      logger.error("request.failed", error, {
        method: request.method,
        path: new URL(request.url).pathname.replace(UUID_SEGMENT, ":id"),
      });
      const internal = new InternalServerError({ cause: error });
      return Response.json(internal.toJSON(), { status: internal.statusCode });
    }
  };
}
