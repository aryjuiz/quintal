import database from "infra/database";
import { createInvite, findValidInvite, INVITE_DAYS } from "models/invite";
import type { Viewer } from "models/session";
import {
  startPwnedServer,
  type PwnedServer,
} from "tests/fixtures/pwned-passwords-server";
import orchestrator from "tests/orchestrator";
import {
  call,
  GOOD,
  nextIp,
  sessionIsValid,
  signInWithPassword,
} from "./password-helpers";

let pwned: PwnedServer;
let admin: Viewer;

beforeAll(async () => {
  pwned = await startPwnedServer();
});

afterAll(async () => {
  await pwned.close();
});

beforeEach(async () => {
  pwned.up();
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  const created = await orchestrator.createUser({
    email: "admin@quintal.local",
    name: "Ary",
  });
  await database.query("UPDATE users SET role = 'admin' WHERE id = $1", [
    created.id,
  ]);
  admin = { ...created, role: "admin" };
});

const signUp = (body: Record<string, unknown>, ip?: string) =>
  call("/api/auth/sign-up/email", { body: { name: "", ...body }, ip });

const countUsers = async () =>
  (await database.query("SELECT count(*)::int AS total FROM users")).rows[0]
    .total;

const userByEmail = async (email: string) =>
  (
    await database.query(
      "SELECT id, role, name, invited_by, email_verified FROM users WHERE email = $1",
      [email],
    )
  ).rows[0];

test("without an invite, signing up stays closed", async () => {
  const before = await countUsers();
  const { response, sessionCookie } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
  });
  expect(response.status).toBe(404);
  expect(sessionCookie).toBeUndefined();
  expect(await countUsers()).toBe(before);
});

test("a valid invite creates a member, signs in and spends the invite", async () => {
  const { token } = await createInvite(admin);
  const { response, sessionCookie } = await signUp({
    email: "  Nova@Quintal.Local ",
    password: GOOD,
    inviteToken: token,
  });
  expect(response.status).toBe(200);
  expect(await sessionIsValid(sessionCookie!)).toBe(true);

  const nova = await userByEmail("nova@quintal.local");
  expect(nova).toMatchObject({
    role: "member",
    name: "",
    invited_by: admin.id,
    email_verified: false,
  });
  const invite = await database.query(
    "SELECT used_by, used_at FROM invites WHERE created_by = $1",
    [admin.id],
  );
  expect(invite.rows[0].used_by).toBe(nova.id);
  expect(invite.rows[0].used_at).toEqual(expect.any(Date));
  expect(await findValidInvite(token)).toBeNull();

  // A senha do cadastro vale para entrar depois.
  const again = await signInWithPassword("nova@quintal.local", GOOD);
  expect(again.response.status).toBe(200);
});

test("the new member lands on the welcome page", async () => {
  const { token } = await createInvite(admin);
  const { sessionCookie } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
    inviteToken: token,
  });
  const diario = await fetch("http://localhost:3000/diario", {
    redirect: "manual",
    headers: { cookie: sessionCookie! },
  });
  expect(diario.status).toBe(307);
  expect(diario.headers.get("location")).toContain("/boas-vindas");
});

test("a used invite does not open a second account", async () => {
  const { token } = await createInvite(admin);
  await signUp({
    email: "um@quintal.local",
    password: GOOD,
    inviteToken: token,
  });
  const before = await countUsers();
  const { response, sessionCookie } = await signUp({
    email: "dois@quintal.local",
    password: GOOD,
    inviteToken: token,
  });
  expect(response.status).toBe(404);
  expect(sessionCookie).toBeUndefined();
  expect(await countUsers()).toBe(before);
});

test("expired, canceled and made-up invites are refused alike", async () => {
  const expired = await createInvite(admin, {
    now: new Date(Date.now() - (INVITE_DAYS + 1) * 86_400_000),
  });
  const canceled = await createInvite(admin);
  await database.query("UPDATE invites SET canceled_at = now() WHERE id = $1", [
    canceled.id,
  ]);
  const before = await countUsers();
  const answers = [];
  for (const inviteToken of [expired.token, canceled.token, "a".repeat(43)]) {
    const { response } = await signUp({
      email: "nova@quintal.local",
      password: GOOD,
      inviteToken,
    });
    answers.push({ status: response.status, body: await response.json() });
  }
  expect(answers[0].status).toBe(404);
  expect(answers[1]).toEqual(answers[0]);
  expect(answers[2]).toEqual(answers[0]);
  expect(await countUsers()).toBe(before);
});

test("an invite from someone who is no longer admin is refused", async () => {
  const { token } = await createInvite(admin);
  await database.query("UPDATE users SET role = 'member' WHERE id = $1", [
    admin.id,
  ]);
  const { response } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
    inviteToken: token,
  });
  expect(response.status).toBe(404);
});

test("a leaked or short password keeps the invite unspent", async () => {
  pwned.leak("vazou-no-cadastro");
  const { token } = await createInvite(admin);
  const leaked = await signUp({
    email: "nova@quintal.local",
    password: "vazou-no-cadastro",
    inviteToken: token,
  });
  expect(leaked.response.status).toBe(400);
  expect(await leaked.response.json()).toMatchObject({
    code: "PASSWORD_COMPROMISED",
  });
  const short = await signUp({
    email: "nova@quintal.local",
    password: "123456789",
    inviteToken: token,
  });
  expect(short.response.status).toBe(400);
  expect(await userByEmail("nova@quintal.local")).toBeUndefined();
  expect(await findValidInvite(token)).not.toBeNull();
});

test("an e-mail that already has an account keeps the invite unspent", async () => {
  const { token } = await createInvite(admin);
  const { response } = await signUp({
    email: "admin@quintal.local",
    password: GOOD,
    inviteToken: token,
  });
  expect(response.status).toBeGreaterThanOrEqual(400);
  expect(await findValidInvite(token)).not.toBeNull();
});

test("the body cannot choose the role", async () => {
  const { token } = await createInvite(admin);
  const { response } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
    inviteToken: token,
    role: "admin",
  });
  // O pedido passa, mas quem decide o papel é o gancho do banco.
  expect(response.status).toBe(200);
  expect(await userByEmail("nova@quintal.local")).toMatchObject({
    role: "member",
    invited_by: admin.id,
  });
});

test("the body cannot choose the inviter", async () => {
  const other = await orchestrator.createUser({ email: "outra@quintal.local" });
  const { token } = await createInvite(admin);
  const { response } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
    inviteToken: token,
    invitedBy: other.id,
  });
  expect(response.status).toBe(400);
  expect(await userByEmail("nova@quintal.local")).toBeUndefined();
  expect(await findValidInvite(token)).not.toBeNull();
});

test("the body cannot mark the e-mail as verified", async () => {
  const { token } = await createInvite(admin);
  const { response } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
    inviteToken: token,
    emailVerified: true,
  });
  expect(response.status).toBe(200);
  expect(await userByEmail("nova@quintal.local")).toMatchObject({
    email_verified: false,
  });
});

test("the sixth sign-up in a minute from one IP is refused", async () => {
  const ip = nextIp();
  for (let i = 0; i < 5; i += 1) {
    const { response } = await signUp(
      {
        email: "nova@quintal.local",
        password: GOOD,
        inviteToken: "b".repeat(43),
      },
      ip,
    );
    expect(response.status).toBe(404);
  }
  const { token } = await createInvite(admin);
  const { response } = await signUp(
    { email: "nova@quintal.local", password: GOOD, inviteToken: token },
    ip,
  );
  expect(response.status).toBe(429);
  expect(await findValidInvite(token)).not.toBeNull();
});

test("the invited person can download their export like anyone", async () => {
  const { token } = await createInvite(admin);
  const { sessionCookie } = await signUp({
    email: "nova@quintal.local",
    password: GOOD,
    inviteToken: token,
  });
  const exported = await call("/api/v1/me/export", {
    cookies: [sessionCookie!],
  });
  expect(exported.response.status).toBe(200);
});
