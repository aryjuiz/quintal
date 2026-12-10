import type { PoolClient } from "pg";
import { ValidationError } from "infra/errors";
import { MEDIA_PER_MOMENT } from "lib/media";
import { MEDIA_SUBQUERY, UUID, type MomentMedia } from "models/moment-data";
import type { Viewer } from "models/session";

// As fotos de um momento: até MEDIA_PER_MOMENT, na ordem escolhida. Nada aqui
// vai para log (nem id, nem descrição).

export type MomentMediaInput = { id: string; alt?: string | null };

export type ParsedMedia = { id: string; alt: string | null }[];

const ALT_MAX = 500;
const invalid = () => new ValidationError({ message: "Foto inválida." });

/**
 * Confere a forma do que chega de fora. Ausente (`undefined`) mantém as fotos;
 * a lista (mesmo vazia) é o novo estado. Descrição vazia vira null. Quem é
 * dono da foto é conferido em setMomentMedia.
 */
export function parseMediaInput(input: unknown): ParsedMedia | undefined {
  if (input === undefined) return undefined;
  if (!Array.isArray(input)) throw invalid();
  if (input.length > MEDIA_PER_MOMENT) {
    throw new ValidationError({
      message: `Cabem até ${MEDIA_PER_MOMENT} fotos num momento.`,
    });
  }
  const seen = new Set<string>();
  return input.map((item: unknown) => {
    if (item === null || typeof item !== "object") throw invalid();
    const { id, alt } = item as { id?: unknown; alt?: unknown };
    if (typeof id !== "string" || !UUID.test(id)) throw invalid();
    const key = id.toLowerCase();
    if (seen.has(key)) throw invalid();
    seen.add(key);
    if (alt !== undefined && alt !== null && typeof alt !== "string") {
      throw new ValidationError({ message: "Descrição da foto inválida." });
    }
    const text = typeof alt === "string" ? alt.trim() : "";
    if (Array.from(text).length > ALT_MAX) {
      throw new ValidationError({
        message: `A descrição da foto passou de ${ALT_MAX} caracteres.`,
      });
    }
    return { id: key, alt: text === "" ? null : text };
  });
}

/**
 * Troca as fotos do momento (que quem chama já travou e confirmou ser do
 * autor). Cada foto precisa ser do viewer, estar pronta, ser de momento e não
 * estar em OUTRO momento; senão a mesma recusa, sem dizer se ela existe. As
 * fotos tiradas ficam soltas: a limpeza as apaga depois.
 */
export async function setMomentMedia(
  client: PoolClient,
  viewer: Viewer,
  momentId: string,
  items: MomentMediaInput[],
): Promise<void> {
  const parsed = parseMediaInput(items) ?? [];
  const ids = parsed.map((item) => item.id);
  if (ids.length > 0) {
    const found = await client.query({
      text: `SELECT md.id FROM media md
             WHERE md.id = ANY($1::uuid[]) AND md.owner_id = $2
               AND md.status = 'ready' AND md.purpose = 'moment'
               AND NOT EXISTS (SELECT 1 FROM moment_media mm
                               WHERE mm.media_id = md.id AND mm.moment_id <> $3)
             FOR UPDATE OF md`,
      values: [ids, viewer.id, momentId],
    });
    if (found.rowCount !== ids.length) throw invalid();
  }
  await client.query({
    text: "DELETE FROM moment_media WHERE moment_id = $1",
    values: [momentId],
  });
  for (const [position, item] of parsed.entries()) {
    await client.query({
      text: `INSERT INTO moment_media (moment_id, media_id, position)
             VALUES ($1, $2, $3)`,
      values: [momentId, item.id, position],
    });
    await client.query({
      text: "UPDATE media SET alt = $2 WHERE id = $1",
      values: [item.id, item.alt],
    });
  }
}

/** As fotos prontas do momento, na ordem (para devolver depois de trocá-las). */
export async function readMomentMedia(
  client: PoolClient,
  momentId: string,
): Promise<MomentMedia[]> {
  const result = await client.query<{ media: MomentMedia[] }>({
    text: `SELECT ${MEDIA_SUBQUERY} AS media FROM moments m WHERE m.id = $1`,
    values: [momentId],
  });
  return result.rows[0].media;
}
