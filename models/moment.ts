import type { PoolClient } from "pg";
import database from "infra/database";
import { parseAudience } from "lib/audience";
import { setAudience } from "models/audience";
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
  type TasteInput,
} from "models/moment-data";
import {
  parseMediaInput,
  readMomentMedia,
  setMomentMedia,
  type ParsedMedia,
} from "models/moment-media";
import { parseSongSnapshot } from "models/music";
import {
  parsePlaceInput,
  resolvePlace,
  type ResolvedPlace,
} from "models/place";
import type { Viewer } from "models/session";
import {
  deleteOrphanManualItems,
  parseTasteInput,
  resolveTaste,
  type ResolvedTaste,
} from "models/taste";

export {
  BODY_MAX,
  validateMomentInput,
  type Moment,
  type MomentInput,
  type MomentKind,
  type MomentTaste,
  type SongSnapshot,
  type TasteInput,
  type TasteItem,
} from "models/moment-data";
export {
  listAuthorDiary,
  listDiary,
  listMomentDays,
  type DiaryPage,
} from "models/moment-list";

/** Só o autor escreve, e só no que não está apagado. */
const LIVE_AUTHORED = `${authoredMomentSql("m", "$1")} AND m.deleted_at IS NULL`;

function checkId(id: string): void {
  if (typeof id !== "string" || !UUID.test(id)) throw new NotFoundError();
}

function songValue(song: SongSnapshot | null): string | null {
  return song === null ? null : JSON.stringify(song);
}

/** As três colunas do gosto, na ordem do SQL: item, status e nota. */
function tasteValues(taste: ResolvedTaste | null) {
  return [taste?.itemId ?? null, taste?.status ?? null, taste?.halves ?? null];
}

export async function createMoment(
  viewer: Viewer,
  input: MomentInput,
  now: Date = new Date(),
): Promise<Moment> {
  // A música e o livro são conferidos aqui também, não só no formulário.
  const valid = validateMomentInput(
    { ...input, song: parseSongSnapshot(input.song) },
    now,
  );
  const tasteInput = parseTasteInput(input.taste);
  const placeInput = input.place == null ? null : parsePlaceInput(input.place);
  const media = parseMediaInput(input.media);
  const audience = parseAudience(input.audience);
  return database.withTransaction(async (client) => {
    const taste =
      tasteInput && (await resolveTaste(client, viewer, tasteInput));
    const place = placeInput && (await resolvePlace(client, placeInput));
    const result = await client.query<MomentRow>({
      text: `INSERT INTO moments AS m (author_id, kind, body, occurred_at,
               occurred_tz, occurred_precision, context_song, taste_item_id,
               taste_status, rating, place_id, place_precision)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING ${COLUMNS}`,
      values: [
        viewer.id,
        valid.kind,
        valid.body,
        valid.occurredAt,
        valid.occurredTz,
        valid.occurredPrecision,
        songValue(valid.song),
        ...tasteValues(taste),
        ...placeValues(place),
      ],
    });
    const moment = toMoment(result.rows[0]);
    if (audience !== "private") {
      await setAudience(client, viewer, moment.id, audience);
    }
    return media ? withMedia(client, viewer, moment, media) : moment;
  });
}

/** Liga as fotos ao momento e devolve o momento com elas. */
async function withMedia(
  client: PoolClient,
  viewer: Viewer,
  moment: Moment,
  media: ParsedMedia,
): Promise<Moment> {
  await setMomentMedia(client, viewer, moment.id, media);
  return { ...moment, media: await readMomentMedia(client, moment.id) };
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
 * Edita um momento do autor. Data, precisão, fuso, música e livro ausentes
 * ficam como estavam (a data é arredondada de novo se a precisão mudar). Um
 * livro escrito à mão que sai do momento e não serve a nenhum outro é apagado.
 */
export async function updateMoment(
  viewer: Viewer,
  id: string,
  input: MomentInput,
  now: Date = new Date(),
): Promise<Moment> {
  checkId(id);
  const audience =
    input.audience === undefined ? null : parseAudience(input.audience);
  return database.withTransaction(async (client) => {
    const current = await client.query<MomentRow>({
      text: `SELECT ${COLUMNS} FROM moments m
             WHERE m.id = $2 AND ${LIVE_AUTHORED} FOR UPDATE`,
      values: [viewer.id, id],
    });
    if (current.rowCount === 0) throw new NotFoundError();
    const updated = await updateLocked(
      client,
      viewer,
      toMoment(current.rows[0]),
      input,
      now,
    );
    if (audience !== null) await setAudience(client, viewer, id, audience);
    return updated;
  });
}

async function updateLocked(
  client: PoolClient,
  viewer: Viewer,
  before: Moment,
  input: MomentInput,
  now: Date,
): Promise<Moment> {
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
  const media = parseMediaInput(input.media);
  const taste =
    input.taste === undefined
      ? keptTaste(before)
      : await resolveOptional(client, viewer, parseTasteInput(input.taste));
  const place =
    input.place === undefined
      ? keptPlace(before)
      : input.place === null
        ? null
        : await keepOrResolvePlace(client, before, input.place);
  const result = await client.query<MomentRow>({
    text: `UPDATE moments AS m
           SET kind = $3, body = $4, occurred_at = $5, occurred_tz = $6,
               occurred_precision = $7, context_song = $8, taste_item_id = $9,
               taste_status = $10, rating = $11, place_id = $12,
               place_precision = $13, updated_at = now()
           WHERE m.id = $2 AND ${LIVE_AUTHORED}
           RETURNING ${COLUMNS}`,
    values: [
      viewer.id,
      before.id,
      valid.kind,
      valid.body,
      valid.occurredAt,
      valid.occurredTz,
      valid.occurredPrecision,
      songValue(valid.song),
      ...tasteValues(taste),
      ...placeValues(place),
    ],
  });
  if (before.taste?.item.provider === "manual") {
    await deleteOrphanManualItems(client, viewer.id);
  }
  const moment = toMoment(result.rows[0]);
  return media ? withMedia(client, viewer, moment, media) : moment;
}

/** As duas colunas do lugar, na ordem do SQL: id e precisão. */
function placeValues(place: ResolvedPlace | null) {
  return [place?.placeId ?? null, place?.precision ?? null];
}

/**
 * O mesmo lugar de antes não copia a precisão de novo: a do catálogo pode ter
 * mudado por uma busca de outra pessoa, e o momento guarda a que foi escolhida.
 */
async function keepOrResolvePlace(
  client: PoolClient,
  before: Moment,
  value: unknown,
): Promise<ResolvedPlace> {
  const input = parsePlaceInput(value);
  if (before.place?.id === input.placeId) return keptPlace(before)!;
  return resolvePlace(client, input);
}

/** Ao editar sem mexer no lugar, fica a precisão que já estava gravada. */
function keptPlace(moment: Moment): ResolvedPlace | null {
  return moment.place
    ? { placeId: moment.place.id, precision: moment.place.precision }
    : null;
}

function keptTaste(moment: Moment): ResolvedTaste | null {
  if (!moment.taste) return null;
  const { item, status, rating } = moment.taste;
  return {
    itemId: item.id,
    status,
    halves: rating === null ? null : rating * 2,
  };
}

async function resolveOptional(
  client: PoolClient,
  viewer: Viewer,
  input: TasteInput | null,
): Promise<ResolvedTaste | null> {
  return input === null ? null : resolveTaste(client, viewer, input);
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
