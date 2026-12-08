import { dayKey, DEFAULT_TZ } from "lib/dates";
import type { ShelfDisc } from "models/shelf";
import type { ShelfObject } from "./tipos";

const LONG = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: DEFAULT_TZ,
});

/** Um disco do modelo do jeito que a Discoteca desenha. */
export function discoDoModelo(disc: ShelfDisc): ShelfObject {
  return {
    id: disc.momentId,
    title: disc.title,
    by: disc.artist,
    coverUrl: disc.artworkUrl,
    addedLabel: LONG.format(disc.addedAt),
    dayHref: `/diario?dia=${dayKey(disc.addedAt, DEFAULT_TZ)}`,
  };
}
