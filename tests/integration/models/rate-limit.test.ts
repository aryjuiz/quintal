import database from "infra/database";
import { authRateLimitStorage } from "models/rate-limit";
import orchestrator from "tests/orchestrator";

const rule = { window: 60, max: 3 };

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("old attempts are forgotten once their window has passed", async () => {
  const now = Date.now();
  await database.query(
    `INSERT INTO auth_rate_limits (key, count, last_request)
     VALUES ('10.1.1.1|/sign-in/magic-link', 2, $1),
            ('10.1.1.2|/sign-in/magic-link', 1, $2)`,
    [now - 2 * 24 * 60 * 60 * 1000, now - 10 * 1000],
  );
  await authRateLimitStorage.consume("10.1.1.3|/sign-in/magic-link", rule);
  const keys = await database.query(
    "SELECT key FROM auth_rate_limits ORDER BY key",
  );
  expect(keys.rows.map((row) => row.key)).toEqual([
    "10.1.1.2|/sign-in/magic-link",
    "10.1.1.3|/sign-in/magic-link",
  ]);
});

test("pruning never resets a window that is still open", async () => {
  const key = "10.1.2.1|/sign-in/magic-link";
  const results = [];
  for (let attempt = 0; attempt < 4; attempt++)
    results.push((await authRateLimitStorage.consume(key, rule)).allowed);
  expect(results).toEqual([true, true, true, false]);
});

test("a request with a shorter window cannot wipe another rule's open window", async () => {
  const key = "10.1.3.1|/sign-in/magic-link";
  await database.query(
    `INSERT INTO auth_rate_limits (key, count, last_request)
     VALUES ($1, 3, $2)`,
    [key, Date.now() - 20 * 1000],
  );
  await authRateLimitStorage.consume("x|/sign-in/social", {
    window: 10,
    max: 3,
  });
  const result = await authRateLimitStorage.consume(key, rule);
  expect(result.allowed).toBe(false);
});
