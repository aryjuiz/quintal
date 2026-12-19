import database from "infra/database";
import { ValidationError } from "infra/errors";
import type { Viewer } from "models/session";

export type ProfileInput = { name: string; diaryTitle?: string; bio?: string };

export type Profile = {
  name: string;
  /** O @, só leitura aqui; nulo até a pessoa escolher. */
  username: string | null;
  diaryTitle: string | null;
  bio: string | null;
};

/** O perfil de quem está olhando. */
export async function findProfile(viewer: Viewer): Promise<Profile> {
  const result = await database.query<{
    name: string;
    username: string | null;
    diary_title: string | null;
    bio: string | null;
  }>({
    text: "SELECT name, username, diary_title, bio FROM users WHERE id = $1",
    values: [viewer.id],
  });
  const row = result.rows[0];
  return {
    name: row?.name ?? viewer.name,
    username: row?.username ?? null,
    diaryTitle: row?.diary_title ?? null,
    bio: row?.bio ?? null,
  };
}

/** Conta caracteres como a pessoa vê (um emoji é um só). */
function length(text: string): number {
  return Array.from(text).length;
}

function optional(
  value: string | undefined,
  max: number,
  message: string,
): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (length(trimmed) > max) throw new ValidationError({ message });
  return trimmed === "" ? null : trimmed;
}

/**
 * Muda o perfil de quem está olhando, e só dele. Campos ausentes ficam como
 * estão; título e bio vazios voltam a não existir.
 */
export async function updateProfile(
  viewer: Viewer,
  input: ProfileInput,
): Promise<void> {
  const name = String(input.name ?? "").trim();
  if (length(name) < 1 || length(name) > 60) {
    throw new ValidationError({ message: "Use de 1 a 60 caracteres no nome." });
  }
  const diaryTitle = optional(
    input.diaryTitle,
    60,
    "Use até 60 caracteres no título.",
  );
  const bio = optional(input.bio, 160, "Use até 160 caracteres na bio.");

  const values: (string | null)[] = [viewer.id, name];
  const sets = ["name = $2", "updated_at = now()"];
  if (diaryTitle !== undefined) {
    values.push(diaryTitle);
    sets.push(`diary_title = $${values.length}`);
  }
  if (bio !== undefined) {
    values.push(bio);
    sets.push(`bio = $${values.length}`);
  }
  await database.query({
    text: `UPDATE users SET ${sets.join(", ")} WHERE id = $1`,
    values,
  });
}
