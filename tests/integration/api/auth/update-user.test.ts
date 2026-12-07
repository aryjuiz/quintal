import database from "infra/database";
import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("the auth API cannot change the profile around updateProfile", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local", name: "Ana" });
  const { cookie, userId } = await orchestrator.signInAs("ana@quintal.local");
  const response = await fetch(`${ORIGIN}/api/auth/update-user`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN, cookie },
    body: JSON.stringify({ name: "x".repeat(200), image: "https://x.test/a" }),
  });
  expect(response.status).toBe(404);
  const user = await database.query(
    "SELECT name, image FROM users WHERE id = $1",
    [userId],
  );
  expect(user.rows[0]).toEqual({ name: "Ana", image: null });
});
