import { grantConsents, missingConsents, revokeConsent } from "models/consent";
import database from "infra/database";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("a new person owes every consent, separately", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  expect(await missingConsents(ana.id)).toEqual([
    "age_18",
    "terms",
    "sensitive_data",
  ]);
  await grantConsents(ana.id, ["age_18", "terms", "sensitive_data"]);
  expect(await missingConsents(ana.id)).toEqual([]);
  await revokeConsent(ana.id, "sensitive_data");
  expect(await missingConsents(ana.id)).toEqual(["sensitive_data"]);
  const audit = await database.query(
    "SELECT action FROM audit_events WHERE user_id = $1 ORDER BY created_at",
    [ana.id],
  );
  expect(audit.rows.map((row) => row.action)).toEqual([
    "consent.granted",
    "consent.revoked",
  ]);
});

test("granting twice keeps one active consent and the audit has no content", async () => {
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await grantConsents(bia.id, ["age_18", "terms"]);
  await grantConsents(bia.id, ["age_18", "terms"]);
  expect(await missingConsents(bia.id)).toEqual(["sensitive_data"]);
  const active = await database.query({
    text: "SELECT count(*)::int AS n FROM consents WHERE user_id = $1 AND revoked_at IS NULL",
    values: [bia.id],
  });
  expect(active.rows[0].n).toBe(2);
  const audit = await database.query({
    text: "SELECT metadata FROM audit_events WHERE user_id = $1 LIMIT 1",
    values: [bia.id],
  });
  expect(audit.rows[0].metadata).toEqual({
    kinds: "age_18,terms",
    version: "2026-12",
  });
});
