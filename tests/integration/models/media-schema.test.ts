import database from "infra/database";
import orchestrator from "tests/orchestrator";

let userId: string;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  userId = (await orchestrator.createUser({ email: "ana@quintal.local" })).id;
});

async function insertMedia(
  overrides: { status?: string; placeholder?: string | null } = {},
): Promise<string> {
  const status = overrides.status ?? "pending";
  const ready = status === "ready";
  const result = await database.query({
    text: `INSERT INTO media (owner_id, purpose, status, content_type, size_bytes,
                              width, height, placeholder)
           VALUES ($1, 'moment', $2, 'image/jpeg', 1000, $3, $4, $5)
           RETURNING id`,
    values: [
      userId,
      status,
      ready ? 4000 : null,
      ready ? 3000 : null,
      overrides.placeholder === undefined
        ? ready
          ? "data:image/webp;base64,AAAA"
          : null
        : overrides.placeholder,
    ],
  });
  return result.rows[0].id;
}

async function insertMoment(): Promise<string> {
  const result = await database.query({
    text: `INSERT INTO moments (author_id, kind, body, occurred_at)
           VALUES ($1, 'thought', 'oi', now()) RETURNING id`,
    values: [userId],
  });
  return result.rows[0].id;
}

async function link(momentId: string, mediaId: string, position: number) {
  await database.query({
    text: `INSERT INTO moment_media (moment_id, media_id, position)
           VALUES ($1, $2, $3)`,
    values: [momentId, mediaId, position],
  });
}

async function count(table: string): Promise<number> {
  const result = await database.query({
    text: `SELECT count(*)::int AS n FROM ${table}`,
  });
  return result.rows[0].n;
}

describe("media", () => {
  test("aceita pendente sem dimensões e pronta com tudo", async () => {
    await insertMedia();
    await insertMedia({ status: "ready" });
    expect(await count("media")).toBe(2);
  });

  test("pronta sem placeholder falha", async () => {
    await expect(
      insertMedia({ status: "ready", placeholder: null }),
    ).rejects.toThrow();
  });

  test("apagar o usuário apaga a media", async () => {
    await insertMedia();
    await database.query({
      text: "DELETE FROM users WHERE id = $1",
      values: [userId],
    });
    expect(await count("media")).toBe(0);
  });

  test("apagar a media limpa o avatar e a capa do usuário", async () => {
    const id = await insertMedia({ status: "ready" });
    await database.query({
      text: "UPDATE users SET avatar_media_id = $1, cover_media_id = $1 WHERE id = $2",
      values: [id, userId],
    });
    await database.query({
      text: "DELETE FROM media WHERE id = $1",
      values: [id],
    });
    const result = await database.query({
      text: "SELECT avatar_media_id, cover_media_id FROM users WHERE id = $1",
      values: [userId],
    });
    expect(result.rows[0]).toEqual({
      avatar_media_id: null,
      cover_media_id: null,
    });
  });
});

describe("moment_media", () => {
  test("uma media em dois momentos falha", async () => {
    const media = await insertMedia();
    await link(await insertMoment(), media, 0);
    await expect(link(await insertMoment(), media, 0)).rejects.toThrow();
  });

  test("posição 4 e posição repetida falham", async () => {
    const moment = await insertMoment();
    await expect(link(moment, await insertMedia(), 4)).rejects.toThrow();
    await link(moment, await insertMedia(), 3);
    await expect(link(moment, await insertMedia(), 3)).rejects.toThrow();
  });

  test("apagar o momento apaga o vínculo e mantém a media", async () => {
    const moment = await insertMoment();
    await link(moment, await insertMedia(), 0);
    await database.query({
      text: "DELETE FROM moments WHERE id = $1",
      values: [moment],
    });
    expect(await count("moment_media")).toBe(0);
    expect(await count("media")).toBe(1);
  });

  test("trocar duas posições numa transação funciona", async () => {
    const moment = await insertMoment();
    const a = await insertMedia();
    const b = await insertMedia();
    await link(moment, a, 0);
    await link(moment, b, 1);
    const client = await database.getNewClient();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE moment_media SET position = 1 - position WHERE moment_id = $1`,
        [moment],
      );
      await client.query("COMMIT");
    } finally {
      await client.end();
    }
    const result = await database.query({
      text: "SELECT media_id FROM moment_media WHERE moment_id = $1 ORDER BY position",
      values: [moment],
    });
    expect(result.rows.map((r) => r.media_id)).toEqual([b, a]);
  });
});
