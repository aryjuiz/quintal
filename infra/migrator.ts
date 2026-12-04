import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { query } from "infra/database";

const MIGRATIONS_DIR = "infra/migrations";
const MIGRATIONS_TABLE = "pgmigrations";
const run = promisify(execFile);

/** Nomes das migrações (sem extensão) que ainda não rodaram, em ordem. */
export async function listPendingMigrations(): Promise<string[]> {
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((file) => /^\d+_.+\.(sql|js|ts)$/.test(file))
    .map((file) => file.replace(/\.(sql|js|ts)$/, ""))
    .sort();
  const applied = new Set(await listAppliedMigrations());
  return files.filter((name) => !applied.has(name));
}

/**
 * Roda as pendentes pela CLI do node-pg-migrate (que só existe em ESM) num
 * processo separado e devolve os nomes aplicados.
 */
export async function runPendingMigrations(): Promise<string[]> {
  const pending = await listPendingMigrations();
  if (pending.length === 0) return [];
  try {
    await run(
      join("node_modules", ".bin", "node-pg-migrate"),
      ["--migrations-dir", MIGRATIONS_DIR, "up"],
      {
        env: process.env,
      },
    );
  } catch (cause) {
    throw new Error(
      "As migrações falharam. Rode npm run migrations:up para ver o erro.",
      { cause },
    );
  }
  const stillPending = new Set(await listPendingMigrations());
  return pending.filter((name) => !stillPending.has(name));
}

async function listAppliedMigrations(): Promise<string[]> {
  const exists = await query<{ table: string | null }>({
    text: "SELECT to_regclass($1) AS table",
    values: [MIGRATIONS_TABLE],
  });
  if (!exists.rows[0].table) return [];
  const result = await query<{ name: string }>(
    `SELECT name FROM ${MIGRATIONS_TABLE} ORDER BY run_on`,
  );
  return result.rows.map((row) => row.name);
}
