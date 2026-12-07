import { AppError, InternalServerError } from "infra/errors";
import { logger } from "infra/logger";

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
        path: new URL(request.url).pathname,
      });
      const internal = new InternalServerError({ cause: error });
      return Response.json(internal.toJSON(), { status: internal.statusCode });
    }
  };
}
