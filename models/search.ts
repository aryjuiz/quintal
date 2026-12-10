import database from "infra/database";
import { ValidationError } from "infra/errors";
import { visibleMomentSql } from "models/authorization/moments";
import {
  COLUMNS,
  toMoment,
  type Moment,
  type MomentRow,
} from "models/moment-data";
import type { Viewer } from "models/session";

const TERM_MAX = 200;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

/**
 * Busca nos momentos que quem olha pode ler pelo predicado único de
 * visibilidade: os seus, os do círculo em que está e os públicos. Sem acento
 * e com radical em português. O termo vai como parâmetro e nunca é
 * registrado em log; `websearch_to_tsquery` aceita qualquer texto sem lançar
 * erro de sintaxe.
 */
export async function searchMoments(
  viewer: Viewer,
  q: string,
  options: { limit?: number } = {},
): Promise<Moment[]> {
  const term = typeof q === "string" ? q.trim() : "";
  if (term === "") return [];
  if (Array.from(term).length > TERM_MAX) {
    throw new ValidationError({ message: "Use até 200 caracteres na busca." });
  }
  const requested = options.limit;
  const limit =
    typeof requested === "number" && Number.isFinite(requested)
      ? Math.min(MAX_LIMIT, Math.max(1, Math.trunc(requested)))
      : DEFAULT_LIMIT;

  const result = await database.query<MomentRow>({
    text: `SELECT ${COLUMNS}
           FROM moments m,
                websearch_to_tsquery('public.pt_unaccent', $2) AS query
           WHERE ${visibleMomentSql("m", "$1")}
             AND m.search_tsv @@ query
           ORDER BY ts_rank(m.search_tsv, query) DESC,
                    m.occurred_at DESC, m.id DESC
           LIMIT $3`,
    values: [viewer.id, term, limit],
  });
  return result.rows.map(toMoment);
}
