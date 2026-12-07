import database from "infra/database";
import { acceptWelcome } from "models/onboarding";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

const NONE = { age_18: false, terms: false, sensitive_data: false };

async function countRows(userId: string) {
  const result = await database.query(
    `SELECT (SELECT count(*)::int FROM consents WHERE user_id = $1) AS consents,
            (SELECT count(*)::int FROM audit_events WHERE user_id = $1) AS events`,
    [userId],
  );
  return result.rows[0];
}

test("missing any of the three boxes grants nothing", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const attempts = [
    NONE,
    { ...NONE, age_18: true },
    { ...NONE, terms: true },
    { ...NONE, sensitive_data: true },
    { age_18: true, terms: true, sensitive_data: false },
    { age_18: true, terms: false, sensitive_data: true },
    { age_18: false, terms: true, sensitive_data: true },
  ];
  for (const boxes of attempts) {
    expect(await acceptWelcome(ana, { name: "Ana", boxes })).toEqual({
      ok: false,
      message: "Para usar o Quintal, marque as três caixas.",
    });
  }
  expect(await countRows(ana.id)).toEqual({ consents: 0, events: 0 });
});

test("a bad name grants nothing", async () => {
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  const boxes = { age_18: true, terms: true, sensitive_data: true };
  expect(await acceptWelcome(bia, { name: "   ", boxes })).toEqual({
    ok: false,
    message: "Use de 1 a 60 caracteres no nome.",
  });
  expect(await countRows(bia.id)).toEqual({ consents: 0, events: 0 });
});

test("three boxes and a name grant the three consents once", async () => {
  const caio = await orchestrator.createUser({ email: "caio@quintal.local" });
  const boxes = { age_18: true, terms: true, sensitive_data: true };
  expect(await acceptWelcome(caio, { name: " Caio ", boxes })).toEqual({
    ok: true,
  });
  expect(await countRows(caio.id)).toEqual({ consents: 3, events: 1 });
  const saved = await database.query(
    "SELECT u.name, a.action FROM users u JOIN audit_events a ON a.user_id = u.id WHERE u.id = $1",
    [caio.id],
  );
  expect(saved.rows).toEqual([{ name: "Caio", action: "consent.granted" }]);
});
