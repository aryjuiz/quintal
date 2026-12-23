import { ValidationError } from "infra/errors";
import type { Place } from "lib/place";
import { ratingFromHalves, type ManualTaste } from "lib/taste";
import type { TasteKind, TasteStatus } from "lib/taste";
import {
  DEFAULT_TZ,
  dayKey,
  isValidTimeZone,
  normalizeOccurredAt,
  type Precision,
} from "lib/dates";

// Tipos, validação e leitura de linhas de momentos. Sem banco: o acesso
// fica em models/moment.ts e models/moment-list.ts.

export type MomentKind = "thought" | "idea";

export type SongSnapshot = {
  provider: "itunes" | "deezer" | "manual";
  providerId: string | null;
  title: string;
  artist: string;
  album: string | null;
  artworkUrl: string | null;
  url: string | null;
};

/** Uma obra do catálogo (de um provedor ou escrita à mão). */
export type TasteItem = {
  id: string;
  kind: TasteKind;
  provider: "openlibrary" | "tmdb" | "manual";
  title: string;
  creator: string | null;
  year: number | null;
  coverUrl: string | null;
};

/** O gosto ligado ao momento: a obra, o status e a nota (½ a 5, ou null). */
export type MomentTaste = {
  item: TasteItem;
  status: TasteStatus;
  rating: number | null;
};

/**
 * O gosto como chega do formulário: um item do catálogo pelo id, ou um item
 * escrito à mão. A nota vem em estrelas (½ a 5).
 */
export type TasteInput = (
  { itemId: string } | { manual: ManualTaste & { kind: TasteKind } }
) & { status: TasteStatus; rating: number | null };

/** Uma foto pronta do momento, com a descrição para leitor de tela. */
export type MomentMedia = {
  id: string;
  width: number;
  height: number;
  placeholder: string;
  alt: string | null;
};

/** Quem escreveu: só o nome e o @, para quem lê ver de quem é. */
export type MomentAuthor = {
  id: string;
  name: string;
  username: string | null;
};

export type Moment = {
  id: string;
  authorId: string;
  author: MomentAuthor;
  kind: MomentKind;
  body: string;
  occurredAt: Date;
  occurredTz: string;
  occurredPrecision: Precision;
  song: SongSnapshot | null;
  taste: MomentTaste | null;
  /** O lugar, na precisão em que foi escolhido para este momento. */
  place: Place | null;
  media: MomentMedia[];
  createdAt: Date;
  updatedAt: Date;
};

/** O lugar como chega do formulário: o id do catálogo de lugares. */
export type PlaceInput = { placeId: string };

export type MomentInput = {
  kind: MomentKind;
  body: string;
  occurredAt?: Date;
  occurredPrecision?: Precision;
  occurredTz?: string;
  song?: SongSnapshot | null;
  taste?: TasteInput | null;
  /** Ausente mantém o lugar; `null` tira. */
  place?: PlaceInput | null;
  /** Ausente mantém as fotos; `[]` tira todas. */
  media?: { id: string; alt?: string | null }[];
  /** Quem lê: "private", "circle" ou "quintal". Conferido em `parseAudience`. */
  audience?: unknown;
};

export const BODY_MAX = 10000;

export const KINDS: readonly string[] = ["thought", "idea"];
export const PRECISIONS: readonly string[] = ["minute", "day", "month", "year"];
const FUTURE_SLACK_MS = 5 * 60_000;
export const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const invalid = (message?: string) =>
  new ValidationError(message ? { message } : undefined);

function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

export function checkTimeZone(tz: string): void {
  if (!isValidTimeZone(tz)) throw invalid("Fuso horário inválido.");
}

/**
 * Confere e completa o que chega de fora. Tira os espaços das pontas do
 * texto, usa agora, minuto e São Paulo como padrões e arredonda a data
 * pela precisão. Nunca registra o texto em log.
 */
export function validateMomentInput(
  input: MomentInput,
  now: Date,
): Required<Omit<MomentInput, "taste" | "media" | "audience" | "place">> {
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (body === "") throw invalid("Escreva alguma coisa antes de guardar.");
  if (Array.from(body).length > BODY_MAX) {
    throw invalid("O texto passou de 10.000 caracteres.");
  }

  const occurredAt = input.occurredAt ?? now;
  if (!isValidDate(occurredAt)) throw invalid();
  if (occurredAt.getTime() > now.getTime() + FUTURE_SLACK_MS) {
    throw invalid("A data não pode estar no futuro.");
  }
  // O fuso vem antes do limite de 1900 porque o limite é no dia local.
  const occurredTz = input.occurredTz ?? DEFAULT_TZ;
  checkTimeZone(occurredTz);
  if (dayKey(occurredAt, occurredTz) < "1900-01-01") {
    throw invalid("Escolha uma data a partir de 1900.");
  }

  if (!KINDS.includes(input.kind)) throw invalid("Tipo de momento inválido.");
  const occurredPrecision = input.occurredPrecision ?? "minute";
  if (!PRECISIONS.includes(occurredPrecision)) {
    throw invalid("Precisão de data inválida.");
  }

  // A forma da música é conferida na tarefa da busca de músicas.
  const song = input.song ?? null;
  if (song !== null && (typeof song !== "object" || Array.isArray(song))) {
    throw invalid();
  }

  return {
    kind: input.kind,
    body,
    occurredAt: normalizeOccurredAt(occurredAt, occurredPrecision, occurredTz),
    occurredPrecision,
    occurredTz,
    song,
  };
}

export const TASTE_ITEM_JSON = (alias: string) =>
  `json_build_object('id', ${alias}.id, 'kind', ${alias}.kind,
     'provider', ${alias}.provider, 'title', ${alias}.title,
     'creator', ${alias}.creator, 'year', ${alias}.year,
     'coverUrl', ${alias}.cover_url)`;

/** As fotos prontas do momento, na ordem escolhida, em JSON (`[]` sem fotos). */
export const MEDIA_SUBQUERY = `COALESCE((SELECT json_agg(json_build_object(
      'id', md.id, 'width', md.width, 'height', md.height,
      'placeholder', md.placeholder, 'alt', md.alt) ORDER BY mm.position)
    FROM moment_media mm JOIN media md ON md.id = mm.media_id
    WHERE mm.moment_id = m.id AND md.status = 'ready'
      AND md.owner_id = m.author_id), '[]'::json)`;

export const COLUMNS = `m.id, m.author_id, m.kind, m.body, m.occurred_at,
  m.occurred_tz, m.occurred_precision, m.context_song, m.created_at,
  m.updated_at, m.taste_status, m.rating,
  (SELECT u.name FROM users u WHERE u.id = m.author_id) AS author_name,
  (SELECT u.username FROM users u WHERE u.id = m.author_id) AS author_username,
  (SELECT ${TASTE_ITEM_JSON("t")} FROM taste_items t
    WHERE t.id = m.taste_item_id) AS taste_item,
  (SELECT json_build_object('id', p.id, 'precision', m.place_precision,
     'name', p.name, 'district', p.district, 'city', p.city,
     'state', p.state, 'countryCode', p.country_code)
    FROM places p WHERE p.id = m.place_id) AS place,
  ${MEDIA_SUBQUERY} AS media`;

export type MomentRow = {
  id: string;
  author_id: string;
  author_name: string;
  author_username: string | null;
  kind: MomentKind;
  body: string;
  occurred_at: Date;
  occurred_tz: string;
  occurred_precision: Precision;
  context_song: SongSnapshot | null;
  created_at: Date;
  updated_at: Date;
  taste_status: TasteStatus | null;
  rating: number | null;
  taste_item: TasteItem | null;
  place: Place | null;
  media: MomentMedia[];
};

export function toMoment(row: MomentRow): Moment {
  return {
    id: row.id,
    authorId: row.author_id,
    author: {
      id: row.author_id,
      name: row.author_name,
      username: row.author_username,
    },
    kind: row.kind,
    body: row.body,
    occurredAt: row.occurred_at,
    occurredTz: row.occurred_tz,
    occurredPrecision: row.occurred_precision,
    song: row.context_song,
    taste:
      row.taste_item && row.taste_status
        ? {
            item: row.taste_item,
            status: row.taste_status,
            rating: ratingFromHalves(row.rating),
          }
        : null,
    place: row.place,
    media: row.media,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
