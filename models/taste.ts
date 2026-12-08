import type { PoolClient, QueryConfig } from "pg";
import { ValidationError } from "infra/errors";
import {
  halvesFromRating,
  isTasteStatus,
  manualTaste,
  ratingLater,
  type TasteKind,
  type TasteStatus,
} from "lib/taste";
import { UUID, type TasteInput } from "models/moment-data";
import type { Viewer } from "models/session";

// O gosto ligado ao momento: confere o que chega do formulário, liga ao
// catálogo e apaga os itens escritos à mão que ficam sem momento. A busca e o
// catálogo estão em models/taste-search.ts.

const MANUAL_KINDS: readonly string[] = ["book", "film", "series"];

const invalidTaste = () => new ValidationError({ message: "Obra inválida." });

/**
 * Confere a forma do gosto que chega de fora (o formulário). Ausente, null ou
 * vazio: null. O resto precisa de um item (pelo id ou escrito à mão), um
 * status do tipo da obra e uma nota de ½ a 5 ou null. Se o item existe e se
 * pode ser usado, quem confere é `resolveTaste`.
 */
export function parseTasteInput(value: unknown): TasteInput | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "object" || Array.isArray(value)) throw invalidTaste();
  const taste = value as Record<string, unknown>;
  const rating = ratingInput(taste.rating);
  if ("itemId" in taste) {
    if (typeof taste.itemId !== "string" || !UUID.test(taste.itemId)) {
      throw invalidTaste();
    }
    // O status depende do tipo do item: resolveTaste confere de novo.
    if (typeof taste.status !== "string") throw invalidTaste();
    return {
      itemId: taste.itemId,
      status: taste.status as TasteStatus,
      rating,
    };
  }
  const manual = taste.manual as Record<string, unknown> | undefined;
  if (
    !manual ||
    typeof manual !== "object" ||
    typeof manual.kind !== "string" ||
    !MANUAL_KINDS.includes(manual.kind)
  ) {
    throw invalidTaste();
  }
  const kind = manual.kind as TasteKind;
  const checked = manualTaste(
    {
      title: typeof manual.title === "string" ? manual.title : "",
      creator: typeof manual.creator === "string" ? manual.creator : "",
      year:
        typeof manual.year === "number" && Number.isInteger(manual.year)
          ? String(manual.year)
          : manual.year === null || manual.year === undefined
            ? ""
            : "inválido",
    },
    kind,
  );
  if ("error" in checked) throw new ValidationError({ message: checked.error });
  const status = taste.status;
  if (!isTasteStatus(kind, status)) throw invalidTaste();
  return { manual: { kind, ...checked.item }, status, rating };
}

function ratingInput(value: unknown): number | null {
  const halves = halvesFromRating(value);
  return halves === null ? null : halves / 2;
}

/** O que vai nas colunas do momento: o item, o status e a nota em meias. */
export type ResolvedTaste = {
  itemId: string;
  status: TasteStatus;
  halves: number | null;
};

/**
 * Liga o gosto a um item do catálogo. Um id precisa ser de um item de
 * provedor ou de um escrito à mão por quem escreve; qualquer outro (inclusive
 * o de outra pessoa) é Obra inválida, sem dizer se existe. O escrito à mão
 * novo entra aqui, com quem escreve como dono.
 */
export async function resolveTaste(
  client: PoolClient,
  viewer: Viewer,
  input: TasteInput,
): Promise<ResolvedTaste> {
  let itemId: string;
  let kind: TasteKind;
  if ("itemId" in input) {
    const found = await client.query<{ id: string; kind: TasteKind }>({
      text: `SELECT id, kind FROM taste_items
             WHERE id = $1 AND (owner_id IS NULL OR owner_id = $2)`,
      values: [input.itemId, viewer.id],
    });
    if (found.rowCount === 0) throw invalidTaste();
    ({ id: itemId, kind } = found.rows[0]);
  } else {
    const { manual } = input;
    const created = await client.query<{ id: string }>({
      text: `INSERT INTO taste_items (kind, provider, owner_id, title, creator, year)
             VALUES ($1, 'manual', $2, $3, $4, $5) RETURNING id`,
      values: [
        manual.kind,
        viewer.id,
        manual.title,
        manual.creator,
        manual.year,
      ],
    });
    itemId = created.rows[0].id;
    kind = manual.kind;
  }
  if (!isTasteStatus(kind, input.status)) throw invalidTaste();
  const halves = halvesFromRating(input.rating);
  if (halves !== null && input.status === "want") {
    throw new ValidationError({ message: ratingLater(kind) });
  }
  return { itemId, status: input.status, halves };
}

/**
 * Apaga itens escritos à mão de `ownerId` que nenhum momento usa mais (nem os
 * apagados que ainda podem voltar). Itens de provedor ficam: são de todos.
 */
export async function deleteOrphanManualItems(
  client: { query: (config: QueryConfig) => Promise<unknown> },
  ownerId: string | null,
): Promise<void> {
  await client.query({
    text: `DELETE FROM taste_items t
           WHERE t.provider = 'manual'
             AND ($1::text IS NULL OR t.owner_id = $1)
             AND NOT EXISTS (SELECT 1 FROM moments m WHERE m.taste_item_id = t.id)`,
    values: [ownerId],
  });
}
