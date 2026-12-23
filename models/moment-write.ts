import type { PoolClient } from "pg";
import type { Moment, SongSnapshot, TasteInput } from "models/moment-data";
import {
  parsePlaceInput,
  resolvePlace,
  type ResolvedPlace,
} from "models/place";
import type { Viewer } from "models/session";
import { resolveTaste, type ResolvedTaste } from "models/taste";

// Os valores de cada coluna do INSERT e do UPDATE de momentos, na ordem do SQL
// de models/moment.ts, e o que fica quando a edição não mexe no campo.

export function songValue(song: SongSnapshot | null): string | null {
  return song === null ? null : JSON.stringify(song);
}

/** As três colunas do gosto, na ordem do SQL: item, status e nota. */
export function tasteValues(taste: ResolvedTaste | null) {
  return [taste?.itemId ?? null, taste?.status ?? null, taste?.halves ?? null];
}

/** As duas colunas do lugar, na ordem do SQL: id e precisão. */
export function placeValues(place: ResolvedPlace | null) {
  return [place?.placeId ?? null, place?.precision ?? null];
}

/**
 * O mesmo lugar de antes não copia a precisão de novo: a do catálogo pode ter
 * mudado por uma busca de outra pessoa, e o momento guarda a que foi escolhida.
 */
export async function keepOrResolvePlace(
  client: PoolClient,
  before: Moment,
  value: unknown,
): Promise<ResolvedPlace> {
  const input = parsePlaceInput(value);
  if (before.place?.id === input.placeId) return keptPlace(before)!;
  return resolvePlace(client, input);
}

/** Ao editar sem mexer no lugar, fica a precisão que já estava gravada. */
export function keptPlace(moment: Moment): ResolvedPlace | null {
  return moment.place
    ? { placeId: moment.place.id, precision: moment.place.precision }
    : null;
}

export function keptTaste(moment: Moment): ResolvedTaste | null {
  if (!moment.taste) return null;
  const { item, status, rating } = moment.taste;
  return {
    itemId: item.id,
    status,
    halves: rating === null ? null : rating * 2,
  };
}

export async function resolveOptional(
  client: PoolClient,
  viewer: Viewer,
  input: TasteInput | null,
): Promise<ResolvedTaste | null> {
  return input === null ? null : resolveTaste(client, viewer, input);
}
