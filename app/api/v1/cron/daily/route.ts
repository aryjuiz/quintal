import { withErrorHandling } from "infra/controller";
import { UnauthorizedError } from "infra/errors";
import { logger } from "infra/logger";
import { isCronAuthorized } from "lib/cron-auth";
import { purgeDeletedMoments, runDueDeletions } from "models/account-deletion";
import { refreshStaleTmdbItems } from "models/taste-search";

/**
 * Rotina diária (cron da Vercel, 03:00 em São Paulo). A Vercel manda
 * `Authorization: Bearer $CRON_SECRET`; sem ele, ou sem CRON_SECRET
 * configurado, 401. Também atualiza as obras do TMDB perto dos 6 meses que
 * os termos dele permitem guardar. O log leva só as contagens.
 */
export const GET = withErrorHandling(async (request) => {
  const header = request.headers.get("authorization");
  if (!isCronAuthorized(header, process.env.CRON_SECRET)) {
    throw new UnauthorizedError();
  }
  const deletedAccounts = await runDueDeletions();
  const purgedMoments = await purgeDeletedMoments();
  const refreshedWorks = await refreshStaleTmdbItems();
  logger.info("cron.daily", { deletedAccounts, purgedMoments, refreshedWorks });
  return Response.json(
    {
      deleted_accounts: deletedAccounts,
      purged_moments: purgedMoments,
      refreshed_works: refreshedWorks,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});
