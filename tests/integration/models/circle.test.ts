import database from "infra/database";
import { cancelDeletion, requestDeletion } from "models/account-deletion";
import {
  addMember,
  CIRCLE_MAX,
  ensureCircle,
  leaveCircle,
  listCirclesIRead,
  listMembers,
  removeMember,
} from "models/circle";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

let counter = 0;
function newUser(name = "Pessoa") {
  counter += 1;
  return orchestrator.createUser({
    email: `circulo${counter}@quintal.local`,
    name,
  });
}

test("ensureCircle creates one circle per person", async () => {
  const ana = await newUser();
  const first = await ensureCircle(null, ana.id);
  const second = await ensureCircle(null, ana.id);
  expect(second).toBe(first);
  const rows = await database.query({
    text: "SELECT 1 FROM circles WHERE owner_id = $1",
    values: [ana.id],
  });
  expect(rows.rowCount).toBe(1);
});

test("addMember refuses yourself and the 26th person", async () => {
  const owner = await newUser();
  await expect(addMember(owner, owner.id)).rejects.toThrow(
    "Você não pode entrar no próprio círculo.",
  );
  for (let i = 0; i < CIRCLE_MAX; i += 1) {
    await addMember(owner, (await newUser()).id);
  }
  expect(await listMembers(owner)).toHaveLength(CIRCLE_MAX);
  await expect(addMember(owner, (await newUser()).id)).rejects.toThrow(
    "Seu círculo chegou a 25 pessoas.",
  );
  expect(await listMembers(owner)).toHaveLength(CIRCLE_MAX);
});

test("the cap holds under concurrent additions", async () => {
  const owner = await newUser();
  const people = await Promise.all(
    Array.from({ length: CIRCLE_MAX + 5 }, () => newUser()),
  );
  const results = await Promise.allSettled(
    people.map((person) => addMember(owner, person.id)),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(
    CIRCLE_MAX,
  );
  expect(await listMembers(owner)).toHaveLength(CIRCLE_MAX);
});

test("addMember with an unknown id is a generic ValidationError", async () => {
  const owner = await newUser();
  await expect(addMember(owner, "nao-existe")).rejects.toMatchObject({
    name: "ValidationError",
    message: "Não achamos essa pessoa.",
  });
});

test("adding twice keeps the first joined_at", async () => {
  const owner = await newUser();
  const bia = await newUser();
  await addMember(owner, bia.id);
  const read = () =>
    database.query({
      text: `SELECT joined_at FROM circle_members WHERE user_id = $1`,
      values: [bia.id],
    });
  const before = (await read()).rows[0].joined_at;
  await addMember(owner, bia.id);
  const after = await read();
  expect(after.rowCount).toBe(1);
  expect(after.rows[0].joined_at).toEqual(before);
});

test("listMembers is ordered by name and carries the username", async () => {
  const owner = await newUser();
  const zeca = await newUser("Zeca");
  const caio = await newUser("Caio");
  await addMember(owner, zeca.id);
  await addMember(owner, caio.id);
  const members = await listMembers(owner);
  expect(members.map((m) => m.name)).toEqual(["Caio", "Zeca"]);
  expect(members[0].username).toMatch(/^u_/);
});

test("removeMember and leaveCircle are silent and idempotent", async () => {
  const owner = await newUser();
  const bia = await newUser();
  await expect(removeMember(owner, bia.id)).resolves.toBeUndefined();
  await addMember(owner, bia.id);
  await removeMember(owner, bia.id);
  await removeMember(owner, bia.id);
  expect(await listMembers(owner)).toHaveLength(0);

  await addMember(owner, bia.id);
  await leaveCircle(bia, owner.id);
  await leaveCircle(bia, owner.id);
  await expect(leaveCircle(bia, "ninguem")).resolves.toBeUndefined();
  expect(await listMembers(owner)).toHaveLength(0);
});

test("listCirclesIRead lists only circles where I am a member", async () => {
  const ana = await newUser("Ana");
  const bia = await newUser("Bia");
  const caio = await newUser("Caio");
  await addMember(ana, bia.id);
  await addMember(caio, ana.id);
  expect((await listCirclesIRead(bia)).map((p) => p.id)).toEqual([ana.id]);
  expect((await listCirclesIRead(ana)).map((p) => p.id)).toEqual([caio.id]);
  expect(await listCirclesIRead(caio)).toEqual([]);
});

test("orchestrator.addToCircle puts a person in the circle", async () => {
  const ana = await newUser();
  const bia = await newUser();
  await orchestrator.addToCircle(ana, bia);
  expect((await listMembers(ana)).map((p) => p.id)).toEqual([bia.id]);
});

test("a circle grant without circle_id is rejected by the database", async () => {
  const ana = await newUser();
  const moment = await database.query({
    text: `INSERT INTO moments (author_id, kind, body, occurred_at)
           VALUES ($1, 'thought', 'oi', now()) RETURNING id`,
    values: [ana.id],
  });
  await expect(
    database.query({
      text: "INSERT INTO moment_grants (moment_id, target) VALUES ($1, 'circle')",
      values: [moment.rows[0].id],
    }),
  ).rejects.toThrow(/moment_grants_circle_target/);
  const circleId = await ensureCircle(null, ana.id);
  await expect(
    database.query({
      text: `INSERT INTO moment_grants (moment_id, target, circle_id)
             VALUES ($1, 'quintal', $2)`,
      values: [moment.rows[0].id, circleId],
    }),
  ).rejects.toThrow(/moment_grants_circle_target/);
});

test("a person with an open deletion request leaves other people's circle lists, and returns on cancel", async () => {
  const ana = await newUser("Ana");
  const bia = await newUser("Bia");
  await addMember(ana, bia.id);

  await requestDeletion(ana);
  expect(await listCirclesIRead(bia)).toEqual([]);
  await cancelDeletion(ana);
  expect((await listCirclesIRead(bia)).map((p) => p.id)).toEqual([ana.id]);

  await requestDeletion(bia);
  expect(await listMembers(ana)).toEqual([]);
  await cancelDeletion(bia);
  expect((await listMembers(ana)).map((p) => p.id)).toEqual([bia.id]);
});
