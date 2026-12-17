import {
  addByUsernameAction,
  leaveCircleAction,
  removeMemberAction,
} from "app/(app)/circulo/actions";
import { listCirclesIRead, listMembers } from "models/circle";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

// As ações leem a sessão do pedido (cookies), que não existe no Jest: o
// portão vira o viewer de teste.
let current: Viewer;
jest.mock("models/session", () => ({
  requireConsentedViewer: async () => current,
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const initial = { ok: true } as const;
const NOT_FOUND = "Não achamos ninguém com esse nome.";

let ana: Viewer;
let bia: Viewer;
let caio: Viewer;
let anaCookie: string;
let biaCookie: string;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({
    email: "ana@quintal.local",
    username: "ana",
  });
  bia = await orchestrator.createUser({
    email: "bia@quintal.local",
    username: "bia",
  });
  caio = await orchestrator.createUser({
    email: "caio@quintal.local",
    username: "caio",
  });
  await orchestrator.grantAllConsents(ana.id);
  await orchestrator.grantAllConsents(bia.id);
  ({ cookie: anaCookie } = await orchestrator.signInAs("ana@quintal.local"));
  ({ cookie: biaCookie } = await orchestrator.signInAs("bia@quintal.local"));
});

describe("addByUsernameAction", () => {
  test("adding @bia puts Bia in Ana's circle, not Ana in Bia's", async () => {
    current = ana;
    const result = await addByUsernameAction(
      initial,
      form({ username: " @Bia " }),
    );
    expect(result).toMatchObject({ ok: true });
    expect((await listMembers(ana)).map((p) => p.id)).toEqual([bia.id]);
    expect(await listMembers(bia)).toEqual([]);
  });

  test("an unknown @, a malformed @ and your own @ give the same message", async () => {
    current = ana;
    for (const username of ["ninguem", "@@@", "joão", "", "ana", "@ANA"]) {
      expect(
        await addByUsernameAction(initial, form({ username })),
      ).toMatchObject({ ok: false, message: NOT_FOUND });
    }
    expect((await listMembers(ana)).map((p) => p.id)).toEqual([bia.id]);
  });

  test("a missing field is just not found", async () => {
    current = ana;
    expect(await addByUsernameAction(initial, new FormData())).toMatchObject({
      ok: false,
      message: NOT_FOUND,
    });
  });

  test("the cap keeps its own message", async () => {
    const dono = await orchestrator.createUser({
      email: "dono@quintal.local",
      username: "dono",
    });
    for (let i = 0; i < 25; i++) {
      const member = await orchestrator.createUser({
        email: `m${i}@quintal.local`,
        username: `membro${i}`,
      });
      await orchestrator.addToCircle(dono, member);
    }
    current = dono;
    expect(
      await addByUsernameAction(initial, form({ username: "caio" })),
    ).toMatchObject({ ok: false, message: "Seu círculo chegou a 25 pessoas." });
  });

  test("more than 30 tries in an hour are refused", async () => {
    const rapida = await orchestrator.createUser({
      email: "rapida@quintal.local",
      username: "rapida",
    });
    current = rapida;
    let last;
    for (let i = 0; i < 31; i++) {
      last = await addByUsernameAction(initial, form({ username: "ninguem" }));
    }
    expect(last).toMatchObject({ ok: false });
    expect((last as { message: string }).message).not.toBe(NOT_FOUND);
  });
});

describe("removeMemberAction and leaveCircleAction", () => {
  test("removing takes the person out and is silent for strangers", async () => {
    await orchestrator.addToCircle(ana, caio);
    current = ana;
    await removeMemberAction(form({ id: caio.id }));
    await removeMemberAction(form({ id: caio.id }));
    await removeMemberAction(form({ id: "nao-e-um-id" }));
    await removeMemberAction(new FormData());
    expect((await listMembers(ana)).map((p) => p.id)).toEqual([bia.id]);
  });

  test("leaving a circle I read is silent, and only touches me", async () => {
    await orchestrator.addToCircle(caio, bia);
    current = bia;
    await leaveCircleAction(form({ id: ana.id }));
    await leaveCircleAction(form({ id: ana.id }));
    await leaveCircleAction(form({ id: "nao-e-um-id" }));
    expect((await listCirclesIRead(bia)).map((p) => p.id)).toEqual([caio.id]);
    expect((await listMembers(ana)).map((p) => p.id)).toEqual([]);
    await orchestrator.addToCircle(ana, bia);
  });
});

describe("page /circulo", () => {
  test("asks for a session and for consents", async () => {
    expect((await get("/circulo")).status).toBe(307);
    await orchestrator.createUser({
      email: "dora@quintal.local",
      username: "dora",
    });
    const { cookie } = await orchestrator.signInAs("dora@quintal.local");
    const response = await get("/circulo", cookie);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).not.toContain("/circulo");
  });

  test("Ana sees Bia in her circle, with name and @ and no e-mail", async () => {
    const html = await (await get("/circulo", anaCookie)).text();
    expect(html).toContain("Quem lê o seu diário");
    expect(html).toContain("@bia");
    expect(html).toContain("Tirar do círculo");
    expect(html).toContain("Adicionar pelo @");
    expect(html).not.toContain("bia@quintal.local");
    expect(html).not.toContain("Ninguém lê o seu diário ainda");
  });

  test("Bia sees Ana in Diários que você lê, linking to her page", async () => {
    const html = await (await get("/circulo", biaCookie)).text();
    expect(html).toContain("Diários que você lê");
    expect(html).toContain('href="/pessoas/ana"');
    expect(html).toContain("Sair");
    expect(html).toContain(
      "Ninguém lê o seu diário ainda. Adicione alguém pelo @.",
    );
  });

  test("a person in nobody's circle sees no reading list", async () => {
    const html = await (await get("/circulo", anaCookie)).text();
    expect(html).not.toContain("Diários que você lê");
  });
});
