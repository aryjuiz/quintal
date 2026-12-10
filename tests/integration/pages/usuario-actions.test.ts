import { chooseUsernameAction } from "app/(onboarding)/boas-vindas/usuario/actions";
import { changeUsernameAction } from "app/(conta)/conta/actions";
import database from "infra/database";
import type { Viewer } from "models/session";
import { findUsername, setUsername } from "models/username";
import orchestrator from "tests/orchestrator";

// As ações leem a sessão do pedido (cookies), que não existe no Jest: o
// portão vira o viewer de teste e o redirect vira uma exceção com o destino.
let current: Viewer;
jest.mock("models/session", () => ({
  requireViewer: async () => current,
  requireConsentedViewerWithoutUsername: async () => current,
}));
jest.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const form = (username: string) => {
  const data = new FormData();
  data.set("username", username);
  return data;
};
const initial = { ok: true };

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

async function withoutUsername(email: string): Promise<Viewer> {
  const person = await orchestrator.createUser({ email });
  await database.query({
    text: "UPDATE users SET username = NULL WHERE id = $1",
    values: [person.id],
  });
  return person;
}

test("choosing an @ saves it and sends the person to the diary", async () => {
  current = await withoutUsername("ana@quintal.local");
  await expect(chooseUsernameAction(initial, form(" @Ana "))).rejects.toThrow(
    "REDIRECT:/diario",
  );
  expect(await findUsername(current)).toBe("ana");
});

test("a bad or taken @ returns the message and keeps what was typed", async () => {
  current = await withoutUsername("bia@quintal.local");
  expect(await chooseUsernameAction(initial, form("joão"))).toEqual({
    ok: false,
    message: "Use de 3 a 20 letras sem acento, números ou _.",
    username: "joão",
  });
  expect(await chooseUsernameAction(initial, form("ANA"))).toEqual({
    ok: false,
    message: "Esse nome não está disponível.",
    username: "ANA",
  });
  expect(await findUsername(current)).toBeNull();
});

test("changing the @ in the account works and frees the old name", async () => {
  const caio = await orchestrator.createUser({
    email: "caio@quintal.local",
    username: "caio",
  });
  current = caio;
  expect(await changeUsernameAction(initial, form("caio_novo"))).toEqual({
    ok: true,
    message: "Nome de usuário guardado.",
    username: "caio_novo",
  });
  expect(await findUsername(caio)).toBe("caio_novo");
  const duda = await orchestrator.createUser({ email: "duda@quintal.local" });
  expect(await setUsername(duda, "caio")).toBe("caio");
});

test("a failed change in the account keeps the old @ and the typed text", async () => {
  const eva = await orchestrator.createUser({
    email: "eva@quintal.local",
    username: "eva",
  });
  current = eva;
  expect(await changeUsernameAction(initial, form("admin"))).toEqual({
    ok: false,
    message: "Esse nome não está disponível.",
    username: "admin",
  });
  expect(await findUsername(eva)).toBe("eva");
});
