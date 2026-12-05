import { redirect } from "next/navigation";
import {
  cancelDeletionAction,
  requestDeletionAction,
} from "app/(conta)/conta/actions";
import database from "infra/database";
import { getPendingDeletion, requestDeletion } from "models/account-deletion";
import { requireViewer, type Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

// As actions leem a sessão do pedido (cookies) e redirecionam; fora do Next,
// a sessão vem do mock e o redirect lança como o de verdade.
jest.mock("models/session", () => ({ requireViewer: jest.fn() }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

let ana: Viewer;

const form = (confirmacao?: string) => {
  const data = new FormData();
  if (confirmacao !== undefined) data.set("confirmacao", confirmacao);
  return data;
};

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  jest.mocked(requireViewer).mockResolvedValue(ana);
  jest.mocked(redirect).mockClear();
});

test("a missing or wrong word deletes nothing", async () => {
  for (const data of [form(), form(""), form("apagar"), form("excluir já")]) {
    expect(await requestDeletionAction({ ok: true }, data)).toEqual({
      ok: false,
      message: "Para confirmar, digite excluir.",
    });
  }
  expect(await getPendingDeletion(ana.id)).toBeNull();
  expect(redirect).not.toHaveBeenCalled();
});

test("the word, in any case, schedules and goes to the sign-in page", async () => {
  await expect(
    requestDeletionAction({ ok: true }, form(" Excluir ")),
  ).rejects.toThrow("NEXT_REDIRECT");
  expect(redirect).toHaveBeenCalledWith("/entrar?aviso=exclusao-agendada");
  expect(await getPendingDeletion(ana.id)).not.toBeNull();
});

test("canceling clears the pending deletion", async () => {
  await requestDeletion(ana);
  await cancelDeletionAction();
  expect(await getPendingDeletion(ana.id)).toBeNull();
  const audit = await database.query(
    "SELECT action FROM audit_events WHERE user_id = $1 ORDER BY created_at",
    [ana.id],
  );
  expect(audit.rows.map((row) => row.action)).toEqual([
    "deletion.requested",
    "deletion.canceled",
  ]);
});

test("without a session the actions stop before touching anything", async () => {
  jest.mocked(requireViewer).mockRejectedValue(new Error("NEXT_REDIRECT"));
  await expect(
    requestDeletionAction({ ok: true }, form("excluir")),
  ).rejects.toThrow("NEXT_REDIRECT");
  await expect(cancelDeletionAction()).rejects.toThrow("NEXT_REDIRECT");
  expect(await getPendingDeletion(ana.id)).toBeNull();
});
