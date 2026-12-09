import database from "infra/database";
import {
  cancelDeletion,
  getPendingDeletion,
  purgeDeletedMoments,
  requestDeletion,
  runDueDeletions,
} from "models/account-deletion";
import { createMoment, deleteMoment } from "models/moment";
import { consumeRateLimit } from "models/rate-limit";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T12:00:00Z");
const ORIGIN = "http://localhost:3000";
const count = async (table: string) =>
  (await database.query(`SELECT count(*)::int AS total FROM ${table}`)).rows[0]
    .total;

/** Tabelas e colunas de texto do esquema em que `needle` ainda aparece. */
async function tablesHolding(needle: string): Promise<string[]> {
  const columns = await database.query<{ table: string; column: string }>(
    `SELECT table_name AS table, column_name AS column
       FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name <> 'pgmigrations'
        AND data_type IN ('text', 'jsonb', 'character varying')`,
  );
  const found: string[] = [];
  for (const { table, column } of columns.rows) {
    const hit = await database.query(
      `SELECT 1 FROM "${table}" WHERE "${column}"::text LIKE $1 LIMIT 1`,
      [`%${needle}%`],
    );
    if (hit.rowCount) found.push(`${table}.${column}`);
  }
  return found;
}

async function askMagicLink(email: string, ip: string): Promise<number> {
  const response = await fetch(`${ORIGIN}/api/auth/sign-in/magic-link`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
      origin: ORIGIN,
    },
    body: JSON.stringify({ email, callbackURL: "/diario" }),
  });
  return response.status;
}

const handWrittenBook = {
  kind: "thought" as const,
  body: "Lendo o caderno.",
  taste: {
    manual: {
      kind: "book" as const,
      title: "Caderno da avó",
      creator: null,
      year: null,
    },
    status: "doing" as const,
    rating: null,
  },
};

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  await orchestrator.deleteAllEmails();
});

test("schedules in 7 days, signs out everywhere and warns by email", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  await orchestrator.deleteAllEmails();

  expect(await requestDeletion(ana, NOW)).toEqual({
    scheduledFor: new Date("2026-12-10T12:00:00Z"),
  });
  const page = await fetch("http://localhost:3000/diario", {
    headers: { cookie },
    redirect: "manual",
  });
  expect(page.headers.get("location")).toContain("/entrar");
  const email = await orchestrator.getLastEmail();
  expect(email?.to).toEqual(["ana@quintal.local"]);
  expect(email?.subject).toBe("Sua conta no Quintal será excluída em 7 dias");
  expect(email?.text).toContain("a partir de 10 de dezembro de 2026");
  expect(email?.text).toContain(
    "Até lá, é só entrar de novo e tocar em Cancelar exclusão.",
  );

  await cancelDeletion(ana);
  expect(await getPendingDeletion(ana.id)).toBeNull();
});

test("signing in again does not cancel; only cancelDeletion does", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await requestDeletion(ana, NOW);
  await orchestrator.signInAs("ana@quintal.local");
  expect(await getPendingDeletion(ana.id)).toEqual({
    scheduledFor: new Date("2026-12-10T12:00:00Z"),
  });
  expect(await runDueDeletions(new Date("2026-12-10T12:01:00Z"))).toBe(1);
});

test("a canceled request is never run, and asking again reopens it", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await requestDeletion(ana, NOW);
  await cancelDeletion(ana);
  expect(await runDueDeletions(new Date("2027-01-01T00:00:00Z"))).toBe(0);
  expect(await count("users")).toBe(1);

  const later = new Date("2026-12-20T12:00:00Z");
  expect(await requestDeletion(ana, later)).toEqual({
    scheduledFor: new Date("2026-12-27T12:00:00Z"),
  });
  expect(await getPendingDeletion(ana.id)).toEqual({
    scheduledFor: new Date("2026-12-27T12:00:00Z"),
  });
  const audit = await database.query(
    "SELECT action, metadata FROM audit_events WHERE user_id = $1 ORDER BY created_at",
    [ana.id],
  );
  expect(audit.rows).toEqual([
    { action: "deletion.requested", metadata: {} },
    { action: "deletion.canceled", metadata: {} },
    { action: "deletion.requested", metadata: {} },
  ]);
});

test("canceling without a pending request changes nothing", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await cancelDeletion(ana);
  expect(await count("audit_events")).toBe(0);
  expect(await getPendingDeletion(ana.id)).toBeNull();
});

test("deletes everything after the grace period, and the email stops working", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await createMoment(ana, { kind: "thought", body: "Vai embora junto." }, NOW);
  await requestDeletion(ana, NOW);
  expect(await runDueDeletions(new Date("2026-12-10T11:59:00Z"))).toBe(0);
  expect(await runDueDeletions(new Date("2026-12-10T12:01:00Z"))).toBe(1);
  expect(await count("users")).toBe(0);
  expect(await count("moments")).toBe(0);

  await orchestrator.deleteAllEmails();
  expect(await askMagicLink("ana@quintal.local", "10.1.1.1")).toBe(200);
  expect(await orchestrator.getLastEmail()).toBeNull();
});

test("no row anywhere keeps the deleted person's id or email", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  await createMoment(ana, { kind: "thought", body: "Some." }, NOW);
  await createMoment(ana, { ...handWrittenBook, body: "Com livro." }, NOW);
  await consumeRateLimit(`music:${ana.id}`, { windowSeconds: 60, max: 30 });
  await consumeRateLimit(`books:${ana.id}`, { windowSeconds: 60, max: 30 });
  await orchestrator.createPasskey(ana.id, { name: "iPhone" });
  await requestDeletion(ana, NOW);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  // Um cadastro de passkey começado e nunca terminado: o desafio guardado
  // leva o id e o e-mail de quem pediu.
  const challenge = await fetch(
    `${ORIGIN}/api/auth/passkey/generate-register-options`,
    { headers: { cookie, origin: ORIGIN, "x-forwarded-for": "10.1.1.3" } },
  );
  expect(challenge.status).toBe(200);
  // Um link pedido e nunca aberto: a linha guarda o e-mail.
  expect(await askMagicLink("ana@quintal.local", "10.1.1.2")).toBe(200);
  await orchestrator.waitForEmail("ana@quintal.local");
  expect(await count("verifications")).toBeGreaterThan(0);
  expect(await tablesHolding(ana.id)).toEqual(
    expect.arrayContaining([
      "consents.user_id",
      "audit_events.user_id",
      "sessions.user_id",
      "app_rate_limits.key",
      "deletion_requests.user_id",
      "taste_items.owner_id",
      "passkeys.user_id",
      "verifications.value",
    ]),
  );

  expect(await runDueDeletions(new Date("2026-12-10T12:01:00Z"))).toBe(1);
  expect(await tablesHolding(ana.id)).toEqual([]);
  expect(await tablesHolding("ana@quintal.local")).toEqual([]);
});

test("only the person who asked is deleted", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await createMoment(bia, { kind: "thought", body: "Fica." }, NOW);
  await consumeRateLimit(`music:${bia.id}`, { windowSeconds: 60, max: 30 });
  await orchestrator.createPasskey(ana.id, { name: "Da Ana" });
  await orchestrator.createPasskey(bia.id, { name: "Da Bia" });
  await requestDeletion(ana, NOW);
  expect(await getPendingDeletion(bia.id)).toBeNull();

  expect(await runDueDeletions(new Date("2026-12-10T12:01:00Z"))).toBe(1);
  const users = await database.query("SELECT email FROM users");
  expect(users.rows).toEqual([{ email: "bia@quintal.local" }]);
  expect(await count("moments")).toBe(1);
  expect(await count("app_rate_limits")).toBe(1);
  const passkeys = await database.query("SELECT name FROM passkeys");
  expect(passkeys.rows).toEqual([{ name: "Da Bia" }]);
});

test("deleted moments are purged after 30 days", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "Apagado." },
    NOW,
  );
  await deleteMoment(ana, moment.id);
  await database.query("UPDATE moments SET deleted_at = $1 WHERE id = $2", [
    new Date("2026-11-01T00:00:00Z"),
    moment.id,
  ]);
  expect(await purgeDeletedMoments(NOW)).toBe(1);
});

test("a purged moment takes its hand-written book along; books still in use stay", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const gone = await createMoment(ana, handWrittenBook, NOW);
  const kept = await createMoment(ana, handWrittenBook, NOW);
  await deleteMoment(ana, gone.id);
  await deleteMoment(ana, kept.id);
  await database.query("UPDATE moments SET deleted_at = $1 WHERE id = $2", [
    new Date("2026-11-01T00:00:00Z"),
    gone.id,
  ]);
  expect(await purgeDeletedMoments(NOW)).toBe(1);
  // O apagado há pouco ainda pode voltar: o livro dele fica.
  const books = await database.query("SELECT id FROM taste_items");
  expect(books.rows).toEqual([{ id: kept.taste?.item.id }]);
});

test("recent deletions and live moments are kept", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await createMoment(ana, { kind: "thought", body: "Vivo." }, NOW);
  const recent = await createMoment(
    ana,
    { kind: "thought", body: "Apagado ontem." },
    NOW,
  );
  await deleteMoment(ana, recent.id);
  await database.query("UPDATE moments SET deleted_at = $1 WHERE id = $2", [
    new Date("2026-11-04T12:00:00Z"),
    recent.id,
  ]);
  expect(await purgeDeletedMoments(NOW)).toBe(0);
  expect(await count("moments")).toBe(2);
});
