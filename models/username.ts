import database from "infra/database";
import { ValidationError } from "infra/errors";
import {
  normalizeUsername,
  USERNAME_TAKEN_MESSAGE,
  validateUsername,
} from "lib/username";
import type { Viewer } from "models/session";

const UNIQUE_VIOLATION = "23505";

/** Guarda o @ de quem está olhando. A corrida é decidida pela UNIQUE. */
export async function setUsername(
  viewer: Viewer,
  input: string,
): Promise<string> {
  const username = validateUsername(input);
  try {
    await database.query({
      text: "UPDATE users SET username = $2 WHERE id = $1",
      values: [viewer.id, username],
    });
  } catch (error) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
      throw new ValidationError({ message: USERNAME_TAKEN_MESSAGE });
    }
    throw error;
  }
  return username;
}

/** O @ de quem está olhando, ou null enquanto não escolheu. */
export async function findUsername(viewer: Viewer): Promise<string | null> {
  const result = await database.query<{ username: string | null }>({
    text: "SELECT username FROM users WHERE id = $1",
    values: [viewer.id],
  });
  return result.rows[0]?.username ?? null;
}

/**
 * Uso interno: quem tem esse @. Nunca vai para a tela sem passar pela regra
 * de quem pode ver quem.
 */
export async function findPersonByUsername(
  input: string,
): Promise<{ id: string; name: string; username: string } | null> {
  const result = await database.query<{
    id: string;
    name: string;
    username: string;
  }>({
    text: "SELECT id, name, username FROM users WHERE username = $1",
    values: [normalizeUsername(input)],
  });
  return result.rows[0] ?? null;
}
