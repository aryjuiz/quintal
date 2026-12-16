import {
  createMomentAction,
  updateMomentAction,
} from "app/(app)/diario/actions";
import database from "infra/database";
import { readAudiences } from "models/audience";
import { createMoment, findMomentForViewer } from "models/moment";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

// As ações leem a sessão do pedido, que não existe no Jest: o portão vira o
// viewer de teste e o redirect vira uma exceção com o destino.
let current: Viewer;
jest.mock("models/session", () => ({
  requireConsentedViewer: async () => current,
}));
jest.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const initial = { ok: true } as const;
const CONFIRM = { ok: false, message: "Confirme quem vai ler." };

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

let ana: Viewer;
let bia: Viewer;
let anaCookie: string;

const countMoments = async () =>
  Number(
    (await database.query({ text: "SELECT count(*) FROM moments" })).rows[0]
      .count,
  );
const readable = (viewer: Viewer, id: string) =>
  findMomentForViewer(viewer, id).then(
    () => true,
    () => false,
  );

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({
    email: "ana@quintal.local",
    name: "Ana",
    username: "ana",
  });
  bia = await orchestrator.createUser({
    email: "bia@quintal.local",
    name: "Bia",
    username: "bia",
  });
  await orchestrator.grantAllConsents(ana.id);
  await orchestrator.addToCircle(ana, bia);
  ({ cookie: anaCookie } = await orchestrator.signInAs("ana@quintal.local"));
  current = ana;
});

test("widening on create without confirmation writes nothing", async () => {
  const result = await createMomentAction(
    initial,
    form({ body: "Para o círculo", kind: "thought", audience: "circle" }),
  );
  expect(result).toEqual(CONFIRM);
  expect(await countMoments()).toBe(0);
});

test("with confirmado=1 the circle can read it", async () => {
  await expect(
    createMomentAction(
      initial,
      form({
        body: "Para o círculo",
        kind: "thought",
        audience: "circle",
        confirmado: "1",
      }),
    ),
  ).rejects.toThrow("REDIRECT:/diario?salvo=1");
  const id = (await database.query({ text: "SELECT id FROM moments" })).rows[0]
    .id as string;
  expect(await readable(bia, id)).toBe(true);
});

test("an unknown audience is a message and nothing is created", async () => {
  const before = await countMoments();
  const result = await createMomentAction(
    initial,
    form({ body: "Nada", kind: "thought", audience: "todos" }),
  );
  expect(result).toEqual({ ok: false, message: "Plateia inválida." });
  expect(await countMoments()).toBe(before);
});

test("a private create needs no confirmation", async () => {
  await expect(
    createMomentAction(
      initial,
      form({ body: "Só meu", kind: "thought", audience: "private" }),
    ),
  ).rejects.toThrow("REDIRECT:/diario?salvo=1");
});

test("editing: widening compares with the saved audience, narrowing is free", async () => {
  const moment = await createMoment(ana, {
    kind: "thought",
    body: "Do círculo",
    audience: "circle",
  });
  const edit = (audience: string, extra: Record<string, string> = {}) =>
    updateMomentAction(
      initial,
      form({
        id: moment.id,
        body: "Do círculo",
        kind: "thought",
        audience,
        ...extra,
      }),
    );

  // circle -> circle não amplia; circle -> quintal sim.
  await expect(edit("circle")).rejects.toThrow("REDIRECT");
  expect(await edit("quintal")).toEqual(CONFIRM);
  expect((await readAudiences(ana, [moment.id])).get(moment.id)).toBe("circle");

  // circle -> private estreita: sem confirmação.
  await expect(edit("private")).rejects.toThrow("REDIRECT");
  expect((await readAudiences(ana, [moment.id])).get(moment.id)).toBe(
    "private",
  );
  expect(await readable(bia, moment.id)).toBe(false);

  // private -> circle amplia de novo.
  expect(await edit("circle")).toEqual(CONFIRM);
  await expect(edit("circle", { confirmado: "1" })).rejects.toThrow("REDIRECT");
  expect(await readable(bia, moment.id)).toBe(true);
});

test("editing someone else's moment is not found, never 'confirme'", async () => {
  const mine = await createMoment(ana, { kind: "thought", body: "Meu" });
  current = bia;
  try {
    const result = await updateMomentAction(
      initial,
      form({ id: mine.id, body: "x", kind: "thought", audience: "circle" }),
    );
    expect(result).toEqual({
      ok: false,
      message: "Não encontramos esse momento.",
    });
  } finally {
    current = ana;
  }
});

test("the own diary badge shows the real audience", async () => {
  const html = await (
    await fetch("http://localhost:3000/diario", {
      headers: { cookie: anaCookie },
    })
  ).text();
  expect(html).toContain("Círculo");
  expect(html).toContain("Só eu");
});

test("the edit page starts on the saved audience", async () => {
  const moment = await createMoment(ana, {
    kind: "thought",
    body: "Aberto ao Quintal",
    audience: "quintal",
  });
  const html = await (
    await fetch(`http://localhost:3000/diario/${moment.id}/editar`, {
      headers: { cookie: anaCookie },
    })
  ).text();
  expect(html).toContain('name="audience"');
  expect(html).toContain('value="quintal"');
  expect(html).toContain("Público");
});

test("an empty diary with a circle names the readers in the composer", async () => {
  const dani = await orchestrator.createUser({
    email: "dani@quintal.local",
    name: "Dani",
    username: "dani",
  });
  await orchestrator.grantAllConsents(dani.id);
  await orchestrator.addToCircle(dani, bia);
  const { cookie } = await orchestrator.signInAs("dani@quintal.local");
  const html = await (
    await fetch("http://localhost:3000/diario", { headers: { cookie } })
  ).text();
  expect(html).toContain("Escreva o primeiro registro do seu caderno.");
  // O composer é de cliente: os membros chegam nas props, no payload da página.
  expect(html).toContain("Bia");
});
