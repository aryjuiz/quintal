import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import { DEFAULT_TZ, dayKey, zonedInputToDate } from "lib/dates";
import { ownMomentSql, visibleMomentSql } from "models/authorization/moments";
import { canSeePerson } from "models/authorization/people";
import {
  checkTimeZone,
  COLUMNS,
  toMoment,
  UUID,
  type Moment,
  type MomentRow,
} from "models/moment-data";
import type { Viewer } from "models/session";

export type DiaryPage = { items: Moment[]; nextCursor: string | null };

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const CURSOR = /^[A-Za-z0-9_-]{1,200}$/;

function clampLimit(limit: number | undefined): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) {
    return DEFAULT_LIMIT;
  }
  return Math.min(MAX_LIMIT, Math.max(1, Math.trunc(limit)));
}

/** O cursor é `occurredAt ISO|id` em base64url: só diz onde a página parou. */
function encodeCursor(moment: Moment): string {
  return Buffer.from(
    `${moment.occurredAt.toISOString()}|${moment.id}`,
  ).toString("base64url");
}

function decodeCursor(cursor: string): { at: Date; id: string } {
  if (!CURSOR.test(cursor)) throw new ValidationError();
  const parts = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  const [at, id] = parts;
  if (parts.length !== 2 || !ISO.test(at) || !UUID.test(id)) {
    throw new ValidationError();
  }
  const date = new Date(at);
  if (Number.isNaN(date.getTime()) || date.toISOString() !== at) {
    throw new ValidationError();
  }
  return { at: date, id };
}

/** O começo do dia local seguinte a `day` (AAAA-MM-DD), no fuso `tz`. */
function startOfNextDay(day: string, tz: string): Date {
  const midnight = new Date(`${day}T00:00:00.000Z`);
  if (
    !DAY.test(day) ||
    Number.isNaN(midnight.getTime()) ||
    midnight.toISOString().slice(0, 10) !== day
  ) {
    throw new ValidationError();
  }
  const next = new Date(midnight.getTime() + 86_400_000);
  return zonedInputToDate(`${next.toISOString().slice(0, 10)}T00:00`, tz);
}

type PageOptions = {
  cursor?: string | null;
  limit?: number;
  day?: string;
  tz?: string;
};

/**
 * Uma página de momentos que quem olha pode ler, do mais recente para o mais
 * antigo: os seus (`authorId` null) ou os de `authorId`. `day` começa a lista
 * no fim daquele dia local (para o "Voltar a um dia"); `cursor` continua de
 * onde a página anterior parou. A lista termina: `nextCursor` nulo.
 */
async function listPage(
  viewer: Viewer,
  authorId: string | null,
  options: PageOptions,
): Promise<DiaryPage> {
  const limit = clampLimit(options.limit);
  const values: unknown[] = [viewer.id];
  const where = [visibleMomentSql("m", "$1")];
  if (authorId === null) {
    where.push(ownMomentSql("m", "$1"));
  } else {
    values.push(authorId);
    where.push(`m.author_id = $${values.length}`);
  }

  if (options.day !== undefined) {
    const tz = options.tz ?? DEFAULT_TZ;
    checkTimeZone(tz);
    values.push(startOfNextDay(options.day, tz));
    where.push(`m.occurred_at < $${values.length}`);
  }
  if (options.cursor) {
    const { at, id } = decodeCursor(options.cursor);
    values.push(at, id);
    where.push(
      `(m.occurred_at, m.id) < ($${values.length - 1}, $${values.length}::uuid)`,
    );
  }
  values.push(limit + 1);

  const result = await database.query<MomentRow>({
    text: `SELECT ${COLUMNS} FROM moments m
           WHERE ${where.join(" AND ")}
           ORDER BY m.occurred_at DESC, m.id DESC
           LIMIT $${values.length}`,
    values,
  });
  const items = result.rows.slice(0, limit).map(toMoment);
  const hasMore = result.rows.length > limit;
  return {
    items,
    nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null,
  };
}

/**
 * O diário de quem olha: só o que a pessoa escreveu, mesmo quando ela lê o
 * círculo de alguém e o Quintal.
 */
export async function listDiary(
  viewer: Viewer,
  options: PageOptions = {},
): Promise<DiaryPage> {
  return listPage(viewer, null, options);
}

/**
 * Os momentos de `authorId` que quem olha pode ler, pela data do momento.
 * Quem não pode ver a pessoa (`canSeePerson`) recebe 404, o mesmo de quem
 * não existe.
 */
export async function listAuthorDiary(
  viewer: Viewer,
  authorId: string,
  options: { cursor?: string | null; limit?: number } = {},
): Promise<DiaryPage> {
  if (!(await canSeePerson(viewer, authorId))) throw new NotFoundError();
  return listPage(viewer, authorId, {
    cursor: options.cursor,
    limit: options.limit,
  });
}

/**
 * Os dias locais (AAAA-MM-DD, no fuso `tz`) com momentos que quem olha
 * escreveu e não apagou, entre `from` (inclusive) e `to` (exclusive). Só
 * entram as precisões de minuto e de dia: um momento "de um mês" não marca
 * um dia no calendário. O dia é calculado com `dayKey`, o mesmo das telas, e
 * o fuso nunca entra no SQL.
 */
export async function listMomentDays(
  viewer: Viewer,
  options: { from: Date; to: Date; tz: string },
): Promise<Set<string>> {
  checkTimeZone(options.tz);
  for (const date of [options.from, options.to]) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      throw new ValidationError();
    }
  }
  const result = await database.query<{ occurred_at: Date }>({
    text: `SELECT m.occurred_at FROM moments m
           WHERE ${visibleMomentSql("m", "$1")}
             AND ${ownMomentSql("m", "$1")}
             AND m.occurred_precision IN ('minute', 'day')
             AND m.occurred_at >= $2 AND m.occurred_at < $3`,
    values: [viewer.id, options.from, options.to],
  });
  return new Set(result.rows.map((row) => dayKey(row.occurred_at, options.tz)));
}
