import {
  createMoment,
  deleteMoment,
  findMomentForViewer,
  listDiary,
  listMomentDays,
  restoreMoment,
} from "models/moment";
import { NotFoundError, ValidationError } from "infra/errors";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T15:00:00Z");
let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

test("only the author reads a moment; others get 404", async () => {
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "  Ouvindo a chuva.  " },
    NOW,
  );
  expect(moment).toMatchObject({
    authorId: ana.id,
    body: "Ouvindo a chuva.",
    occurredPrecision: "minute",
    occurredTz: "America/Sao_Paulo",
    song: null,
  });
  await expect(findMomentForViewer(ana, moment.id)).resolves.toMatchObject({
    id: moment.id,
  });
  await expect(findMomentForViewer(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(findMomentForViewer(ana, "nao-e-uuid")).rejects.toBeInstanceOf(
    NotFoundError,
  );
  expect((await listDiary(bia)).items).toEqual([]);
});

test("validation speaks Portuguese", async () => {
  const fail = (input: object) =>
    createMoment(ana, { kind: "thought", body: "ok", ...input } as never, NOW);
  await expect(fail({ body: "   " })).rejects.toThrow(
    "Escreva alguma coisa antes de guardar.",
  );
  await expect(fail({ body: "a".repeat(10001) })).rejects.toThrow(
    "O texto passou de 10.000 caracteres.",
  );
  await expect(
    fail({ occurredAt: new Date("2026-12-03T15:06:00Z") }),
  ).rejects.toThrow("A data não pode estar no futuro.");
  await expect(
    fail({ occurredAt: new Date("1899-12-31T12:00:00Z") }),
  ).rejects.toThrow("Escolha uma data a partir de 1900.");
  await expect(fail({ occurredTz: "Marte/Olimpo" })).rejects.toBeInstanceOf(
    ValidationError,
  );
});

test("retroactive dates keep their precision and hostile text is stored as is", async () => {
  const old = await createMoment(
    ana,
    {
      kind: "idea",
      body: "<script>alert(1)</script>",
      occurredAt: new Date("2019-06-20T18:00:00Z"),
      occurredPrecision: "year",
    },
    NOW,
  );
  // Em 1º de janeiro de 2019 São Paulo estava no horário de verão (GMT-02).
  expect(old.occurredAt.toISOString()).toBe("2019-01-01T02:00:00.000Z");
  expect(old.body).toBe("<script>alert(1)</script>");
});

test("delete hides and restore brings back", async () => {
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "Talvez apague." },
    NOW,
  );
  await deleteMoment(ana, moment.id);
  await expect(findMomentForViewer(ana, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(deleteMoment(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(restoreMoment(ana, moment.id)).resolves.toMatchObject({
    id: moment.id,
  });
});

test("the diary pages by occurred date with a cursor", async () => {
  for (let index = 0; index < 35; index++) {
    await createMoment(
      ana,
      {
        kind: "thought",
        body: `Dia ${index}`,
        occurredAt: new Date(Date.UTC(2026, 10, 1, 12) + index * 3600_000),
      },
      NOW,
    );
  }
  const first = await listDiary(ana);
  expect(first.items).toHaveLength(30);
  expect(first.items[0].body).toBe("Dia 34");
  const second = await listDiary(ana, { cursor: first.nextCursor });
  expect(second.items.map((item) => item.body)).toEqual([
    "Dia 4",
    "Dia 3",
    "Dia 2",
    "Dia 1",
    "Dia 0",
  ]);
  expect(second.nextCursor).toBeNull();
});

test("days for the calendar follow the local time zone", async () => {
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Tarde da noite",
      occurredAt: new Date("2026-12-03T02:30:00Z"),
    },
    NOW,
  );
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Almoço",
      occurredAt: new Date("2026-12-03T15:00:00Z"),
    },
    NOW,
  );
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Um mês inteiro",
      occurredAt: new Date("2026-11-10T12:00:00Z"),
      occurredPrecision: "month",
    },
    NOW,
  );
  await createMoment(
    bia,
    {
      kind: "thought",
      body: "De outra pessoa",
      occurredAt: new Date("2026-12-01T12:00:00Z"),
    },
    NOW,
  );
  const days = await listMomentDays(ana, {
    from: new Date("2026-11-01T03:00:00Z"),
    to: new Date("2027-01-01T03:00:00Z"),
    tz: "America/Sao_Paulo",
  });
  expect([...days].sort()).toEqual(["2026-12-02", "2026-12-03"]);
});
