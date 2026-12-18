import database from "infra/database";
import { NotFoundError } from "infra/errors";
import { estiloOuPadrao, estiloValido, type EstiloDiario } from "lib/diario";
import type { Viewer } from "models/session";

/**
 * O estilo do diário de `ownerId`. Por ora só a própria pessoa lê; a fase 1
 * troca pela regra de perfil. Quem não pode ver recebe 404.
 */
export async function findDiaryStyle(
  viewer: Viewer,
  ownerId: string,
): Promise<EstiloDiario> {
  if (ownerId !== viewer.id) throw new NotFoundError();
  const result = await database.query<{
    diary_color: string;
    diary_cover: string;
    diary_font: string;
  }>({
    text: "SELECT diary_color, diary_cover, diary_font FROM users WHERE id = $1",
    values: [ownerId],
  });
  const row = result.rows[0];
  if (!row) throw new NotFoundError();
  // O CHECK do banco só vale para o que for gravado de agora em diante.
  return estiloOuPadrao({
    cor: row.diary_color,
    capa: row.diary_cover,
    letra: row.diary_font,
  });
}

/** Guarda o estilo do diário de quem está olhando, e só dele. */
export async function updateDiaryStyle(
  viewer: Viewer,
  input: { cor: string; capa: string; letra: string },
): Promise<void> {
  const estilo = estiloValido(input);
  await database.query({
    text: `UPDATE users
           SET diary_color = $2, diary_cover = $3, diary_font = $4, updated_at = now()
           WHERE id = $1`,
    values: [viewer.id, estilo.cor, estilo.capa, estilo.letra],
  });
}
