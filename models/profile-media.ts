import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import { mediaPath } from "lib/media";
import type { Viewer } from "models/session";

/** Uma foto pronta, com as duas telas: `src` (md) e `fullSrc` (lg). */
export type PhotoRef = {
  mediaId: string;
  src: string;
  fullSrc: string;
  width: number;
  height: number;
  placeholder: string;
  alt: string | null;
};

export type PhotoRow = {
  id: string;
  width: number;
  height: number;
  placeholder: string;
  alt: string | null;
};

export function toPhotoRef(row: PhotoRow): PhotoRef {
  return {
    mediaId: row.id,
    src: mediaPath(row.id, "md"),
    fullSrc: mediaPath(row.id, "lg"),
    width: row.width,
    height: row.height,
    placeholder: row.placeholder,
    alt: row.alt,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * O perfil só é visível ao dono por enquanto. Quando a fase 1 trouxer
 * `visiblePersonSql`, esta é a única conferência a trocar (como
 * `visibleProfileMediaSql`, que decide o acesso à foto em si).
 */
function assertProfileVisible(viewer: Viewer, ownerId: string): void {
  if (viewer.id !== ownerId) throw new NotFoundError();
}

/** A foto de perfil e a capa de `ownerId`, ou 404 se o perfil não é visível. */
export async function findProfilePhotos(
  viewer: Viewer,
  ownerId: string,
): Promise<{ avatar: PhotoRef | null; cover: PhotoRef | null }> {
  assertProfileVisible(viewer, ownerId);
  const columns = (alias: string, prefix: string) =>
    ["id", "width", "height", "placeholder", "alt"]
      .map((c) => `${alias}.${c} AS ${prefix}_${c}`)
      .join(", ");
  const result = await database.query<Record<string, unknown>>({
    text: `SELECT ${columns("a", "a")}, ${columns("c", "c")}
           FROM users u
           LEFT JOIN media a ON a.id = u.avatar_media_id
             AND a.status = 'ready' AND a.owner_id = u.id
           LEFT JOIN media c ON c.id = u.cover_media_id
             AND c.status = 'ready' AND c.owner_id = u.id
           WHERE u.id = $1`,
    values: [ownerId],
  });
  const row = result.rows[0];
  if (!row) throw new NotFoundError();
  const pick = (prefix: string): PhotoRef | null => {
    if (row[`${prefix}_id`] == null) return null;
    return toPhotoRef({
      id: row[`${prefix}_id`] as string,
      width: row[`${prefix}_width`] as number,
      height: row[`${prefix}_height`] as number,
      placeholder: row[`${prefix}_placeholder`] as string,
      alt: row[`${prefix}_alt`] as string | null,
    });
  };
  return { avatar: pick("a"), cover: pick("c") };
}

async function setPhoto(
  viewer: Viewer,
  mediaId: string | null,
  column: "avatar_media_id" | "cover_media_id",
  purpose: "avatar" | "cover",
): Promise<void> {
  if (mediaId === null) {
    await database.query({
      text: `UPDATE users SET ${column} = NULL, updated_at = now() WHERE id = $1`,
      values: [viewer.id],
    });
    return;
  }
  // Mesma mensagem para id inválido, de outra pessoa, pendente ou de outro uso.
  const invalid = new ValidationError({ message: "Foto inválida." });
  if (typeof mediaId !== "string" || !UUID.test(mediaId)) throw invalid;
  const result = await database.query({
    text: `UPDATE users SET ${column} = $2, updated_at = now()
           WHERE id = $1 AND EXISTS (
             SELECT 1 FROM media
             WHERE id = $2 AND owner_id = $1 AND status = 'ready' AND purpose = $3
           )`,
    values: [viewer.id, mediaId, purpose],
  });
  if (result.rowCount !== 1) throw invalid;
}

/** Define (ou, com `null`, tira) a foto de perfil de quem olha. */
export function setProfilePhoto(
  viewer: Viewer,
  mediaId: string | null,
): Promise<void> {
  return setPhoto(viewer, mediaId, "avatar_media_id", "avatar");
}

/** Define (ou, com `null`, tira) a capa de quem olha. */
export function setCoverPhoto(
  viewer: Viewer,
  mediaId: string | null,
): Promise<void> {
  return setPhoto(viewer, mediaId, "cover_media_id", "cover");
}
