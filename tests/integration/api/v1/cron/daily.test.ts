import database from "infra/database";
import { requestDeletion } from "models/account-deletion";
import { createMoment, deleteMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

const URL = "http://localhost:3000/api/v1/cron/daily";
const call = (authorization?: string) =>
  fetch(URL, { headers: authorization ? { authorization } : {} });

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("without the secret, 401 and nothing runs", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await requestDeletion(ana, new Date("2026-11-01T12:00:00Z"));

  for (const authorization of [
    undefined,
    "Bearer errado",
    "Bearer somente-desenvolvimentx",
    "somente-desenvolvimento",
  ]) {
    const response = await call(authorization);
    expect(response.status).toBe(401);
    expect((await response.json()).name).toBe("UnauthorizedError");
  }
  const users = await database.query(
    "SELECT count(*)::int AS total FROM users",
  );
  expect(users.rows[0].total).toBe(1);
});

test("with the secret, runs the routines and says how many", async () => {
  const response = await call("Bearer somente-desenvolvimento");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({
    deleted_accounts: 0,
    purged_moments: 0,
    refreshed_works: 0,
  });
});

test("a due deletion and an old deleted moment go away", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await requestDeletion(ana, new Date("2026-11-01T12:00:00Z"));
  const old = await createMoment(bia, { kind: "thought", body: "Velho." });
  await deleteMoment(bia, old.id);
  await database.query("UPDATE moments SET deleted_at = $1 WHERE id = $2", [
    new Date("2026-10-01T00:00:00Z"),
    old.id,
  ]);

  const response = await call("Bearer somente-desenvolvimento");
  expect(await response.json()).toEqual({
    deleted_accounts: 1,
    purged_moments: 1,
    refreshed_works: 0,
  });
});
