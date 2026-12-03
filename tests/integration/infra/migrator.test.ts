import database from "infra/database";
import { listPendingMigrations, runPendingMigrations } from "infra/migrator";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
});

afterAll(async () => {
  await database.getPool().end();
});

test("lists the extensions migration as pending", async () => {
  expect(await listPendingMigrations()).toEqual([
    expect.stringMatching(/^\d+_extensions$/),
  ]);
});

test("runs pending migrations only once", async () => {
  expect(await runPendingMigrations()).toHaveLength(1);
  expect(await runPendingMigrations()).toEqual([]);
  const result = await database.query(
    "SELECT count(*)::int AS total FROM pg_extension WHERE extname = 'unaccent'",
  );
  expect(result.rows[0].total).toBe(1);
});
