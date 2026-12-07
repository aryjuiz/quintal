import {
  createMoment,
  deleteMoment,
  findMomentForViewer,
  findOwnMoment,
  listDiary,
  listMomentDays,
  restoreMoment,
  updateMoment,
} from "models/moment";
import { NotFoundError, ValidationError } from "infra/errors";
import orchestrator from "tests/orchestrator";

// Quem não é autor nunca escreve, apaga, restaura nem descobre datas alheias.

const NOW = new Date("2026-12-03T15:00:00Z");
const DECEMBER = {
  from: new Date("2026-12-01T03:00:00Z"),
  to: new Date("2027-01-01T03:00:00Z"),
  tz: "America/Sao_Paulo",
};
let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

const write = (body: string, occurredAt = new Date("2026-12-03T02:30:00Z")) =>
  createMoment(ana, { kind: "thought", body, occurredAt }, NOW);

test("someone else cannot update, delete or restore a moment, and it stays as it was", async () => {
  const moment = await write("Só meu.");
  await expect(
    updateMoment(bia, moment.id, { kind: "idea", body: "Invadido." }, NOW),
  ).rejects.toBeInstanceOf(NotFoundError);
  await expect(deleteMoment(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await deleteMoment(ana, moment.id);
  await expect(restoreMoment(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(findMomentForViewer(ana, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(restoreMoment(ana, moment.id)).resolves.toEqual(moment);
});

test("ids that are not UUIDs are 404 on every path", async () => {
  const input = { kind: "thought" as const, body: "x" };
  await expect(updateMoment(ana, "1 OR 1=1", input)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(deleteMoment(ana, "../x")).rejects.toBeInstanceOf(NotFoundError);
  await expect(restoreMoment(ana, "")).rejects.toBeInstanceOf(NotFoundError);
});

test("the author updates; absent fields keep their values; a deleted moment cannot be updated", async () => {
  const moment = await write("Primeiro rascunho.");
  const updated = await updateMoment(
    ana,
    moment.id,
    { kind: "idea", body: " Versão final. " },
    NOW,
  );
  expect(updated).toMatchObject({
    id: moment.id,
    kind: "idea",
    body: "Versão final.",
    occurredAt: moment.occurredAt,
    occurredPrecision: "minute",
  });
  await expect(
    updateMoment(ana, moment.id, { kind: "idea", body: "   " }, NOW),
  ).rejects.toThrow("Escreva alguma coisa antes de guardar.");
  await deleteMoment(ana, moment.id);
  await expect(deleteMoment(ana, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(
    updateMoment(ana, moment.id, { kind: "idea", body: "Depois." }, NOW),
  ).rejects.toBeInstanceOf(NotFoundError);
});

test("restoring a moment that was not deleted changes nothing", async () => {
  const moment = await write("Nunca apagado.");
  await expect(restoreMoment(ana, moment.id)).resolves.toEqual(moment);
});

test("someone else's calendar never shows my days", async () => {
  await write("Tarde da noite");
  expect([...(await listMomentDays(ana, DECEMBER))]).toEqual(["2026-12-02"]);
  expect([...(await listMomentDays(bia, DECEMBER))]).toEqual([]);
});

test("a deleted moment leaves the diary and the calendar", async () => {
  const moment = await write("Vai sumir.");
  await deleteMoment(ana, moment.id);
  expect((await listDiary(ana)).items).toEqual([]);
  expect([...(await listMomentDays(ana, DECEMBER))]).toEqual([]);
});

test("going back to a day starts at the end of that local day", async () => {
  await write("Tarde da noite");
  await write("Almoço", new Date("2026-12-03T15:00:00Z"));
  const bodies = async (options: object) =>
    (await listDiary(ana, options)).items.map((item) => item.body);
  expect(await bodies({ day: "2026-12-02" })).toEqual(["Tarde da noite"]);
  expect(await bodies({ day: "2026-12-03" })).toEqual([
    "Almoço",
    "Tarde da noite",
  ]);
  expect(await bodies({ day: "2026-12-02", tz: "UTC" })).toEqual([]);
  expect(await bodies({ day: "2026-12-01" })).toEqual([]);
  expect((await listDiary(bia, { day: "2026-12-03" })).items).toEqual([]);
});

test("the diary refuses malformed days, cursors and time zones", async () => {
  for (const options of [
    { day: "2026-13-01" },
    { day: "2026-02-30" },
    { day: "ontem" },
    { cursor: "isso não é base64" },
    { cursor: Buffer.from("2026-12-03|abc").toString("base64url") },
    { cursor: Buffer.from("nada|nada").toString("base64url") },
  ]) {
    await expect(listDiary(ana, options)).rejects.toBeInstanceOf(
      ValidationError,
    );
  }
  await expect(
    listDiary(ana, { day: "2026-12-03", tz: "Marte/Olimpo" }),
  ).rejects.toThrow("Fuso horário inválido.");
  await expect(
    listMomentDays(ana, { ...DECEMBER, tz: "Marte/Olimpo" }),
  ).rejects.toThrow("Fuso horário inválido.");
});

test("the page size is clamped", async () => {
  await write("Um", new Date("2026-12-01T12:00:00Z"));
  await write("Dois", new Date("2026-12-02T12:00:00Z"));
  const page = await listDiary(ana, { limit: 0 });
  expect(page.items.map((item) => item.body)).toEqual(["Dois"]);
  const rest = await listDiary(ana, { limit: 0, cursor: page.nextCursor });
  expect(rest.items.map((item) => item.body)).toEqual(["Um"]);
  expect(rest.nextCursor).toBeNull();
  expect((await listDiary(ana, { limit: 10_000 })).items).toHaveLength(2);
});

test("the edit page loads only the author's live moments", async () => {
  const moment = await write("Rascunho da Ana");
  await expect(findOwnMoment(ana, moment.id)).resolves.toMatchObject({
    body: "Rascunho da Ana",
  });
  await expect(findOwnMoment(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await deleteMoment(ana, moment.id);
  await expect(findOwnMoment(ana, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(findOwnMoment(ana, "nao-e-um-id")).rejects.toBeInstanceOf(
    NotFoundError,
  );
});
