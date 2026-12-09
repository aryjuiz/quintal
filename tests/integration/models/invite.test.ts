import { createHash } from "node:crypto";
import database from "infra/database";
import { NotFoundError, RateLimitError } from "infra/errors";
import {
  cancelInvite,
  canInvite,
  consumeInvite,
  createInvite,
  findValidInvite,
  INVITE_DAYS,
  listInvites,
  markInviteUsed,
} from "models/invite";
import type { Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

let admin: Viewer;
let bia: Viewer;

const OPEN = { membersCanInvite: true } as const;
const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

async function makeAdmin(viewer: Viewer): Promise<Viewer> {
  await database.query("UPDATE users SET role = 'admin' WHERE id = $1", [
    viewer.id,
  ]);
  return { ...viewer, role: "admin" };
}

/** Alguém que entrou por um convite (o cadastro tem teste próprio). */
async function accept(token: string, email: string) {
  const consumed = await consumeInvite(token);
  expect(consumed).not.toBeNull();
  const user = await orchestrator.createUser({ email });
  await database.query("UPDATE users SET invited_by = $1 WHERE id = $2", [
    consumed!.createdBy,
    user.id,
  ]);
  await markInviteUsed(token, user.id);
  return user;
}

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  admin = await makeAdmin(
    await orchestrator.createUser({
      email: "admin@quintal.local",
      name: "Ary",
    }),
  );
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

describe("who can invite", () => {
  test("until M3, only the admin", () => {
    expect(canInvite(admin)).toBe(true);
    expect(canInvite(bia)).toBe(false);
    expect(canInvite(bia, OPEN)).toBe(true);
  });

  test("a member asking for an invite gets 404 and nothing is stored", async () => {
    await expect(createInvite(bia)).rejects.toBeInstanceOf(NotFoundError);
    const rows = await database.query("SELECT 1 FROM invites");
    expect(rows.rowCount).toBe(0);
  });
});

describe("creating", () => {
  test("returns a long random token and stores only its hash", async () => {
    const { token } = await createInvite(admin);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const raw = await database.query(
      "SELECT 1 FROM invites WHERE token_hash = $1",
      [token],
    );
    expect(raw.rowCount).toBe(0);
    const hashed = await database.query(
      "SELECT created_by FROM invites WHERE token_hash = $1",
      [sha256(token)],
    );
    expect(hashed.rows).toEqual([{ created_by: admin.id }]);
  });

  test(`lasts ${INVITE_DAYS} days`, async () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const { expiresAt } = await createInvite(admin, { now });
    expect(expiresAt.toISOString()).toBe("2026-12-16T12:00:00.000Z");
  });

  test("two invites never share a token", async () => {
    const one = await createInvite(admin);
    const two = await createInvite(admin);
    expect(one.token).not.toBe(two.token);
  });

  test("the 21st invite in an hour is refused", async () => {
    for (let i = 0; i < 20; i += 1) await createInvite(admin);
    await expect(createInvite(admin)).rejects.toBeInstanceOf(RateLimitError);
  });
});

describe("validity", () => {
  test("a fresh invite is valid and names who invited", async () => {
    const { token } = await createInvite(admin);
    expect(await findValidInvite(token)).toEqual({ inviterName: "Ary" });
  });

  test("a made-up or malformed token is not", async () => {
    expect(await findValidInvite("x".repeat(43))).toBeNull();
    expect(await findValidInvite("curto")).toBeNull();
    expect(await findValidInvite("")).toBeNull();
  });

  test("an expired invite is not", async () => {
    const now = new Date(Date.now() - (INVITE_DAYS + 1) * 86_400_000);
    const { token } = await createInvite(admin, { now });
    expect(await findValidInvite(token)).toBeNull();
    expect(await consumeInvite(token)).toBeNull();
  });

  test("a used invite is not, and cannot be used again", async () => {
    const { token } = await createInvite(admin);
    await accept(token, "nova@quintal.local");
    expect(await findValidInvite(token)).toBeNull();
    expect(await consumeInvite(token)).toBeNull();
  });

  test("a canceled invite is not", async () => {
    const { token, id } = await createInvite(admin);
    await cancelInvite(admin, id);
    expect(await findValidInvite(token)).toBeNull();
    expect(await consumeInvite(token)).toBeNull();
  });

  test("two people racing for one invite: only one gets it", async () => {
    const { token } = await createInvite(admin);
    const results = await Promise.all([
      consumeInvite(token),
      consumeInvite(token),
      consumeInvite(token),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  test("an invite from someone who stopped being admin stops working", async () => {
    const { token } = await createInvite(admin);
    await database.query("UPDATE users SET role = 'member' WHERE id = $1", [
      admin.id,
    ]);
    expect(await findValidInvite(token)).toBeNull();
    expect(await consumeInvite(token)).toBeNull();
  });
});

describe("quota (only used invites count; the admin has none)", () => {
  test("the admin invites past any quota", async () => {
    await database.query("UPDATE users SET invite_quota = 0 WHERE id = $1", [
      admin.id,
    ]);
    const { token } = await createInvite(admin);
    expect(await findValidInvite(token)).not.toBeNull();
  });

  test("with members open, generating is free and acceptance spends the quota", async () => {
    await database.query("UPDATE users SET invite_quota = 1 WHERE id = $1", [
      bia.id,
    ]);
    const first = await createInvite(bia, { rules: OPEN });
    const second = await createInvite(bia, { rules: OPEN });
    expect(await findValidInvite(second.token, OPEN)).not.toBeNull();

    const consumed = await consumeInvite(first.token, OPEN);
    expect(consumed).not.toBeNull();
    const newcomer = await orchestrator.createUser({
      email: "c@quintal.local",
    });
    await database.query("UPDATE users SET invited_by = $1 WHERE id = $2", [
      bia.id,
      newcomer.id,
    ]);

    expect(await findValidInvite(second.token, OPEN)).toBeNull();
    expect(await consumeInvite(second.token, OPEN)).toBeNull();
  });

  test("a member with quota zero has no valid invite", async () => {
    await database.query("UPDATE users SET invite_quota = 0 WHERE id = $1", [
      bia.id,
    ]);
    const { token } = await createInvite(bia, { rules: OPEN });
    expect(await findValidInvite(token, OPEN)).toBeNull();
  });

  test("with members closed (today), a member's invite never works", async () => {
    const { token } = await createInvite(bia, { rules: OPEN });
    expect(await findValidInvite(token)).toBeNull();
    expect(await consumeInvite(token)).toBeNull();
  });
});

describe("listing and canceling", () => {
  test("lists my pending and used invites, never someone else's", async () => {
    const other = await makeAdmin(
      await orchestrator.createUser({ email: "outra@quintal.local" }),
    );
    const pending = await createInvite(admin);
    const used = await createInvite(admin);
    await accept(used.token, "nova@quintal.local");
    await database.query("UPDATE users SET name = 'Nina' WHERE email = $1", [
      "nova@quintal.local",
    ]);
    const canceled = await createInvite(admin);
    await cancelInvite(admin, canceled.id);
    await createInvite(admin, {
      now: new Date(Date.now() - (INVITE_DAYS + 1) * 86_400_000),
    });
    await createInvite(other);

    const list = await listInvites(admin);
    expect(list.pending.map((invite) => invite.id)).toEqual([pending.id]);
    expect(list.pending[0].expiresAt).toEqual(pending.expiresAt);
    expect(list.used).toEqual([
      { id: used.id, name: "Nina", usedAt: expect.any(Date) },
    ]);
    // Nada de token na lista: ele só aparece uma vez, ao gerar.
    expect(JSON.stringify(list)).not.toContain(pending.token);
  });

  test("canceling someone else's invite is 404 and it stays valid", async () => {
    const other = await makeAdmin(
      await orchestrator.createUser({ email: "outra@quintal.local" }),
    );
    const { token, id } = await createInvite(other);
    await expect(cancelInvite(admin, id)).rejects.toBeInstanceOf(NotFoundError);
    expect(await findValidInvite(token)).not.toBeNull();
  });

  test("canceling a used invite is 404", async () => {
    const { token, id } = await createInvite(admin);
    await accept(token, "nova@quintal.local");
    await expect(cancelInvite(admin, id)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("a malformed id is 404, not a database error", async () => {
    await expect(cancelInvite(admin, "nao-e-um-id")).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe("deleting accounts", () => {
  test("the inviter's invites go away; the invited keep their account", async () => {
    const { token } = await createInvite(admin);
    const nova = await accept(token, "nova@quintal.local");
    await database.query("DELETE FROM users WHERE id = $1", [admin.id]);
    const invites = await database.query("SELECT 1 FROM invites");
    expect(invites.rowCount).toBe(0);
    const left = await database.query(
      "SELECT invited_by FROM users WHERE id = $1",
      [nova.id],
    );
    expect(left.rows).toEqual([{ invited_by: null }]);
  });

  test("deleting the invited person keeps the inviter's list without them", async () => {
    const { token } = await createInvite(admin);
    const nova = await accept(token, "nova@quintal.local");
    await database.query("DELETE FROM users WHERE id = $1", [nova.id]);
    const list = await listInvites(admin);
    expect(list.used).toEqual([]);
    expect(list.pending).toEqual([]);
  });
});
