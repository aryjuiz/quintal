import type { PoolClient } from "pg";
import database from "infra/database";
import { NotFoundError, RateLimitError, ValidationError } from "infra/errors";
import { logger } from "infra/logger";
import { processPhoto } from "infra/media/process-photo";
import { getStorage } from "infra/storage";
import {
  PHOTO_MAX_BYTES,
  SIGNED_URL_SECONDS,
  VARIANTS,
  PHOTO_TYPES,
  type MediaPurpose,
  type MediaVariant,
} from "lib/media";
import { visibleMediaSql } from "models/media/visibility";
import { UUID } from "models/moment-data";
import { consumeRateLimit } from "models/rate-limit";
import type { Viewer } from "models/session";

export type UploadTicket = {
  id: string;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresAt: Date;
};

export type ReadyMedia = {
  id: string;
  width: number;
  height: number;
  placeholder: string;
  alt: string | null;
};

const TICKET_SECONDS = 600;
const PENDING_MAX = 20;
const REQUESTS_PER_HOUR = 60;
const PURPOSES: readonly string[] = ["moment", "avatar", "cover"];

/** Extensão fixa de cada variante, igual à que o `processPhoto` devolve. */
const VARIANT_EXT: Record<MediaVariant, "webp" | "jpg"> = {
  sm: "webp",
  md: "webp",
  lg: "webp",
  original: "jpg",
};

const EXT_TYPE = { webp: "image/webp", jpg: "image/jpeg" } as const;

export const rawKey = (ownerId: string, mediaId: string) =>
  `raw/${ownerId}/${mediaId}`;

export function variantKey(
  ownerId: string,
  mediaId: string,
  variant: MediaVariant,
  ext: string = VARIANT_EXT[variant],
): string {
  return `media/${ownerId}/${mediaId}/${variant}.${ext}`;
}

/** Rota estável da imagem; quem lê passa pela checagem de acesso. */
export function mediaPath(id: string, variant: MediaVariant): string {
  return `/api/v1/media/${id}/${variant}`;
}

function invalid(message: string) {
  return new ValidationError({ message });
}

export async function createUpload(
  viewer: Viewer,
  input: { purpose: MediaPurpose; type: string; size: number },
): Promise<UploadTicket> {
  const { purpose, type, size } = input;
  if (!PURPOSES.includes(purpose)) throw invalid("Pedido inválido.");
  if (!(PHOTO_TYPES as readonly string[]).includes(type)) {
    throw invalid("Use uma foto JPEG, PNG ou WebP.");
  }
  if (!Number.isInteger(size) || size <= 0 || size > PHOTO_MAX_BYTES) {
    throw invalid("A foto precisa ter até 40 MB.");
  }

  await consumeRateLimit(`media:${viewer.id}`, {
    windowSeconds: 3600,
    max: REQUESTS_PER_HOUR,
  });
  const pending = await database.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM media
     WHERE owner_id = $1 AND status = 'pending'`,
    [viewer.id],
  );
  if (pending.rows[0].total >= PENDING_MAX) throw new RateLimitError();

  const created = await database.query<{ id: string }>(
    `INSERT INTO media (owner_id, purpose, content_type, size_bytes)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [viewer.id, purpose, type, size],
  );
  const id = created.rows[0].id;
  const uploadUrl = await getStorage().presignPut(rawKey(viewer.id, id), {
    contentType: type,
    size,
    expiresIn: TICKET_SECONDS,
  });
  return {
    id,
    uploadUrl,
    headers: { "Content-Type": type },
    expiresAt: new Date(Date.now() + TICKET_SECONDS * 1000),
  };
}

type Row = {
  status: "pending" | "ready";
  content_type: string;
  size_bytes: string;
  width: number | null;
  height: number | null;
  placeholder: string | null;
  alt: string | null;
};

const toReady = (id: string, row: Row): ReadyMedia => ({
  id,
  width: row.width!,
  height: row.height!,
  placeholder: row.placeholder!,
  alt: row.alt,
});

/**
 * Concluir um upload: confere o bruto, processa, grava as variantes limpas e
 * apaga o bruto. Se o arquivo não presta, a linha `pending` some junto.
 * Concluir de novo devolve a mesma foto, sem reprocessar.
 */
export async function completeUpload(
  viewer: Viewer,
  id: string,
): Promise<ReadyMedia> {
  if (!UUID.test(id)) throw new NotFoundError();
  const outcome = await database.withTransaction(async (client) => {
    const found = await client.query<Row>(
      `SELECT status, content_type, size_bytes, width, height, placeholder, alt
       FROM media WHERE id = $1 AND owner_id = $2 FOR UPDATE`,
      [id, viewer.id],
    );
    const row = found.rows[0];
    if (!row) throw new NotFoundError();
    if (row.status === "ready") return { media: toReady(id, row) };
    return processRaw(client, viewer, id, row);
  });
  if ("error" in outcome) throw outcome.error;
  return outcome.media;
}

async function processRaw(
  client: PoolClient,
  viewer: Viewer,
  id: string,
  row: Row,
): Promise<{ media: ReadyMedia } | { error: Error }> {
  const storage = getStorage();
  const raw = rawKey(viewer.id, id);

  // Falha: apaga a linha e o bruto; o erro sobe depois do COMMIT.
  const discard = async (reason: string, error: Error) => {
    logger.warn("media.upload.discarded", { reason });
    await client.query("DELETE FROM media WHERE id = $1", [id]);
    await storage.delete([raw]);
    return { error };
  };

  const head = await storage.head(raw);
  if (!head) {
    return { error: invalid("A foto ainda não chegou. Envie de novo.") };
  }
  if (
    head.size !== Number(row.size_bytes) ||
    head.contentType !== row.content_type
  ) {
    return discard(
      "mismatch",
      invalid("A foto enviada não confere com o pedido."),
    );
  }
  const bytes = await storage.get(raw);
  if (!bytes) {
    return { error: invalid("A foto ainda não chegou. Envie de novo.") };
  }

  let processed;
  try {
    processed = await processPhoto(bytes);
  } catch (error) {
    return discard(
      "unreadable",
      error instanceof Error
        ? error
        : invalid("Não conseguimos ler essa foto."),
    );
  }

  for (const file of processed.files) {
    await storage.put(
      variantKey(viewer.id, id, file.variant, file.ext),
      file.bytes,
      file.contentType,
    );
  }
  await client.query(
    `UPDATE media SET status = 'ready', width = $2, height = $3,
       placeholder = $4, ready_at = now()
     WHERE id = $1`,
    [id, processed.width, processed.height, processed.placeholder],
  );
  await storage.delete([raw]);
  return {
    media: {
      id,
      width: processed.width,
      height: processed.height,
      placeholder: processed.placeholder,
      alt: row.alt,
    },
  };
}

/**
 * URL assinada e curta de uma variante, só se o viewer pode ver a foto. Quem
 * não pode (ou foto que não existe, `pending`, variante inválida) recebe o
 * mesmo `NotFoundError`.
 */
export async function signedMediaUrl(
  viewer: Viewer,
  id: string,
  variant: MediaVariant,
): Promise<string> {
  if (!UUID.test(id) || !VARIANTS.includes(variant)) throw new NotFoundError();
  const found = await database.query<{ owner_id: string }>(
    `SELECT media.owner_id FROM media
     WHERE media.id = $2 AND ${visibleMediaSql("media", "$1")}`,
    [viewer.id, id],
  );
  const row = found.rows[0];
  if (!row) throw new NotFoundError();
  const ext = VARIANT_EXT[variant];
  return getStorage().presignGet(variantKey(row.owner_id, id, variant), {
    expiresIn: SIGNED_URL_SECONDS,
    contentType: EXT_TYPE[ext],
  });
}
