import database from "infra/database";
import { listPendingMigrations, runPendingMigrations } from "infra/migrator";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
});

afterAll(async () => {
  await database.getPool().end();
});

test("lists every migration as pending, in order", async () => {
  const pending = await listPendingMigrations();
  expect(pending[0]).toMatch(/^\d+_extensions$/);
  expect(pending).toEqual([...pending].sort());
});

test("runs pending migrations only once", async () => {
  const pending = await listPendingMigrations();
  expect(await runPendingMigrations()).toEqual(pending);
  expect(await runPendingMigrations()).toEqual([]);
  const result = await database.query(
    "SELECT count(*)::int AS total FROM pg_extension WHERE extname = 'unaccent'",
  );
  expect(result.rows[0].total).toBe(1);
});
