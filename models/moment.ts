import database from "infra/database";
import { NotFoundError } from "infra/errors";
import {
  authoredMomentSql,
  visibleMomentSql,
} from "models/authorization/moments";
import {
  COLUMNS,
  toMoment,
  UUID,
  validateMomentInput,
  type Moment,
  type MomentInput,
  type MomentRow,
  type SongSnapshot,
} from "models/moment-data";
import { parseSongSnapshot } from "models/music";
import type { Viewer } from "models/session";

export {
  BODY_MAX,
  validateMomentInput,
  type Moment,
  type MomentInput,
  type MomentKind,
  type SongSnapshot,
} from "models/moment-data";
export { listDiary, listMomentDays, type DiaryPage } from "models/moment-list";

/** Só o autor escreve, e só no que não está apagado. */
const LIVE_AUTHORED = `${authoredMomentSql("m", "$1")} AND m.deleted_at IS NULL`;

function checkId(id: string): void {
  if (typeof id !== "string" || !UUID.test(id)) throw new NotFoundError();
}

function songValue(song: SongSnapshot | null): string | null {
  return song === null ? null : JSON.stringify(song);
}

export async function createMoment(
  viewer: Viewer,
  input: MomentInput,
  now: Date = new Date(),
): Promise<Moment> {
  // A música é conferida aqui também, não só no formulário.
  const valid = validateMomentInput(
    { ...input, song: parseSongSnapshot(input.song) },
    now,
  );
  const result = await database.query<MomentRow>({
    text: `INSERT INTO moments AS m (author_id, kind, body, occurred_at,
             occurred_tz, occurred_precision, context_song)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING ${COLUMNS}`,
    values: [
      viewer.id,
      valid.kind,
      valid.body,
      valid.occurredAt,
      valid.occurredTz,
      valid.occurredPrecision,
      songValue(valid.song),
    ],
  });
  return toMoment(result.rows[0]);
}

/** Um momento que quem olha pode ler. Qualquer outro caso é 404. */
export async function findMomentForViewer(
  viewer: Viewer,
  id: string,
): Promise<Moment> {
  checkId(id);
  const result = await database.query<MomentRow>({
    text: `SELECT ${COLUMNS} FROM moments m
           WHERE m.id = $2 AND ${visibleMomentSql("m", "$1")}`,
    values: [viewer.id, id],
  });
  if (result.rowCount === 0) throw new NotFoundError();
  return toMoment(result.rows[0]);
}

/** Um momento vivo do próprio autor, para a página de edição. Senão, 404. */
export async function findOwnMoment(
  viewer: Viewer,
  id: string,
): Promise<Moment> {
  checkId(id);
  const result = await database.query<MomentRow>({
    text: `SELECT ${COLUMNS} FROM moments m WHERE m.id = $2 AND ${LIVE_AUTHORED}`,
    values: [viewer.id, id],
  });
  if (result.rowCount === 0) throw new NotFoundError();
  return toMoment(result.rows[0]);
}

/**
 * Edita um momento do autor. Data, precisão, fuso e música ausentes ficam
 * como estavam (a data é arredondada de novo se a precisão mudar).
 */
export async function updateMoment(
  viewer: Viewer,
  id: string,
  input: MomentInput,
  now: Date = new Date(),
): Promise<Moment> {
  checkId(id);
  const current = await database.query<MomentRow>({
    text: `SELECT ${COLUMNS} FROM moments m WHERE m.id = $2 AND ${LIVE_AUTHORED}`,
    values: [viewer.id, id],
  });
  if (current.rowCount === 0) throw new NotFoundError();
  const before = toMoment(current.rows[0]);
  const valid = validateMomentInput(
    {
      ...input,
      occurredAt: input.occurredAt ?? before.occurredAt,
      occurredPrecision: input.occurredPrecision ?? before.occurredPrecision,
      occurredTz: input.occurredTz ?? before.occurredTz,
      song:
        input.song === undefined ? before.song : parseSongSnapshot(input.song),
    },
    now,
  );
  const result = await database.query<MomentRow>({
    text: `UPDATE moments AS m
           SET kind = $3, body = $4, occurred_at = $5, occurred_tz = $6,
               occurred_precision = $7, context_song = $8, updated_at = now()
           WHERE m.id = $2 AND ${LIVE_AUTHORED}
           RETURNING ${COLUMNS}`,
    values: [
      viewer.id,
      id,
      valid.kind,
      valid.body,
      valid.occurredAt,
      valid.occurredTz,
      valid.occurredPrecision,
      songValue(valid.song),
    ],
  });
  if (result.rowCount === 0) throw new NotFoundError();
  return toMoment(result.rows[0]);
}

/** Marca como apagado: some de toda leitura; `restoreMoment` traz de volta. */
export async function deleteMoment(viewer: Viewer, id: string): Promise<void> {
  checkId(id);
  const result = await database.query({
    text: `UPDATE moments AS m SET deleted_at = now()
           WHERE m.id = $2 AND ${LIVE_AUTHORED}`,
    values: [viewer.id, id],
  });
  if (result.rowCount === 0) throw new NotFoundError();
}

/** Traz de volta um momento apagado. Restaurar o que não foi apagado não muda nada. */
export async function restoreMoment(
  viewer: Viewer,
  id: string,
): Promise<Moment> {
  checkId(id);
  const result = await database.query<MomentRow>({
    text: `UPDATE moments AS m SET deleted_at = NULL
           WHERE m.id = $2 AND ${authoredMomentSql("m", "$1")}
           RETURNING ${COLUMNS}`,
    values: [viewer.id, id],
  });
  if (result.rowCount === 0) throw new NotFoundError();
  return toMoment(result.rows[0]);
}
