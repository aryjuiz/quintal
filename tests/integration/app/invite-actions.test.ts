import { revalidatePath } from "next/cache";
import {
  cancelInviteAction,
  createInviteAction,
} from "app/(conta)/conta/invite-actions";
import database from "infra/database";
import { createInvite, findValidInvite } from "models/invite";
import { requireViewer, type Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

jest.mock("models/session", () => ({ requireViewer: jest.fn() }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

let admin: Viewer;
let bia: Viewer;

const form = (id: string) => {
  const data = new FormData();
  data.set("id", id);
  return data;
};

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  const created = await orchestrator.createUser({
    email: "admin@quintal.local",
  });
  await database.query("UPDATE users SET role = 'admin' WHERE id = $1", [
    created.id,
  ]);
  admin = { ...created, role: "admin" };
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  jest.mocked(revalidatePath).mockClear();
});

test("the admin gets the token once, to build the link", async () => {
  jest.mocked(requireViewer).mockResolvedValue(admin);
  const result = await createInviteAction();
  expect(result).toEqual({
    ok: true,
    token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
  });
  expect(
    await findValidInvite((result as { token: string }).token),
  ).not.toBeNull();
  expect(revalidatePath).toHaveBeenCalledWith("/conta");
});

test("a member cannot create invites yet", async () => {
  jest.mocked(requireViewer).mockResolvedValue(bia);
  expect(await createInviteAction()).toEqual({
    ok: false,
    message: "Os convites ainda não estão abertos.",
  });
  const rows = await database.query("SELECT 1 FROM invites");
  expect(rows.rowCount).toBe(0);
});

test("the admin cancels their own invite", async () => {
  jest.mocked(requireViewer).mockResolvedValue(admin);
  const { id, token } = await createInvite(admin);
  await cancelInviteAction(form(id));
  expect(await findValidInvite(token)).toBeNull();
  expect(revalidatePath).toHaveBeenCalledWith("/conta");
});

test("nobody cancels someone else's invite", async () => {
  const { id, token } = await createInvite(admin);
  jest.mocked(requireViewer).mockResolvedValue(bia);
  await cancelInviteAction(form(id));
  expect(await findValidInvite(token)).not.toBeNull();
});
