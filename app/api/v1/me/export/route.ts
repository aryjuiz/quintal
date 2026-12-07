import { withErrorHandling } from "infra/controller";
import { UnauthorizedError } from "infra/errors";
import { recordAuditEvent } from "models/audit";
import { buildExport } from "models/export";
import { getViewer } from "models/session";

/**
 * Baixa tudo o que a pessoa escreveu. Basta a sessão (não os consentimentos):
 * o direito de levar os próprios dados vale mesmo para quem retirou um
 * consentimento. Sem sessão, 401, nunca um redirect. O evento de auditoria não
 * leva conteúdo.
 */
export const GET = withErrorHandling(async () => {
  const viewer = await getViewer();
  if (!viewer) throw new UnauthorizedError();
  const { filename, bytes } = await buildExport(viewer);
  await recordAuditEvent(viewer.id, "export.downloaded");
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
