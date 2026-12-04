import database, { getNewClient } from "infra/database";

test("runs queries against the local Postgres", async () => {
  const result = await database.query("SELECT 1 AS ok");
  expect(result.rows[0].ok).toBe(1);
});

test("a wrong password never shows up in the error", async () => {
  const original = process.env.DATABASE_URL;
  process.env.DATABASE_URL =
    "postgres://local_user:wrong-pass-xyz@localhost:5433/quintal_dev";
  try {
    const failure = await getNewClient().then(
      () => null,
      (error: Error) => error,
    );
    expect(failure).toBeInstanceOf(Error);
    expect(String(failure?.message)).not.toContain("wrong-pass-xyz");
  } finally {
    process.env.DATABASE_URL = original;
  }
});

afterAll(async () => {
  await database.getPool().end();
});
