import { ValidationError } from "infra/errors";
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

export type Moment = {
  id: string;
  authorId: string;
  kind: MomentKind;
  body: string;
  occurredAt: Date;
  occurredTz: string;
  occurredPrecision: Precision;
  song: SongSnapshot | null;
  createdAt: Date;
  updatedAt: Date;
};

export type MomentInput = {
  kind: MomentKind;
  body: string;
  occurredAt?: Date;
  occurredPrecision?: Precision;
  occurredTz?: string;
  song?: SongSnapshot | null;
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
): Required<MomentInput> {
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

export const COLUMNS = `m.id, m.author_id, m.kind, m.body, m.occurred_at,
  m.occurred_tz, m.occurred_precision, m.context_song, m.created_at,
  m.updated_at`;

export type MomentRow = {
  id: string;
  author_id: string;
  kind: MomentKind;
  body: string;
  occurred_at: Date;
  occurred_tz: string;
  occurred_precision: Precision;
  context_song: SongSnapshot | null;
  created_at: Date;
  updated_at: Date;
};

export function toMoment(row: MomentRow): Moment {
  return {
    id: row.id,
    authorId: row.author_id,
    kind: row.kind,
    body: row.body,
    occurredAt: row.occurred_at,
    occurredTz: row.occurred_tz,
    occurredPrecision: row.occurred_precision,
    song: row.context_song,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
