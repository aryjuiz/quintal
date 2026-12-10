import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import { readAudiences, setAudience } from "models/audience";
import { createMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

let counter = 0;
function newUser() {
  counter += 1;
  return orchestrator.createUser({
    email: `plateia${counter}@quintal.local`,
    name: "Pessoa",
  });
}

async function grants(momentId: string) {
  const result = await database.query({
    text: `SELECT target, circle_id, created_at FROM moment_grants
           WHERE moment_id = $1 ORDER BY target`,
    values: [momentId],
  });
  return result.rows as {
    target: string;
    circle_id: string | null;
    created_at: Date;
  }[];
}

const input = { kind: "thought" as const, body: "Um momento." };

test("a new moment without audience is private and has no grants", async () => {
  const ana = await newUser();
  const moment = await createMoment(ana, input);
  expect(await grants(moment.id)).toEqual([]);
  const map = await readAudiences(ana, [moment.id]);
  expect(map.get(moment.id)).toBe("private");
});

test("circle writes one grant to the author's circle", async () => {
  const ana = await newUser();
  const moment = await createMoment(ana, { ...input, audience: "circle" });
  const rows = await grants(moment.id);
  expect(rows).toHaveLength(1);
  expect(rows[0].target).toBe("circle");
  const circle = await database.query({
    text: "SELECT id FROM circles WHERE owner_id = $1",
    values: [ana.id],
  });
  expect(rows[0].circle_id).toBe(circle.rows[0].id);
  expect((await readAudiences(ana, [moment.id])).get(moment.id)).toBe("circle");
});

test("quintal writes one quintal grant", async () => {
  const ana = await newUser();
  const moment = await createMoment(ana, { ...input, audience: "quintal" });
  const rows = await grants(moment.id);
  expect(rows).toHaveLength(1);
  expect(rows[0].target).toBe("quintal");
  expect(rows[0].circle_id).toBeNull();
  expect((await readAudiences(ana, [moment.id])).get(moment.id)).toBe(
    "quintal",
  );
});

test("switching replaces the grant and private removes them", async () => {
  const ana = await newUser();
  const moment = await createMoment(ana, { ...input, audience: "circle" });
  await database.withTransaction((client) =>
    setAudience(client, ana, moment.id, "quintal"),
  );
  expect((await grants(moment.id)).map((g) => g.target)).toEqual(["quintal"]);
  await database.withTransaction((client) =>
    setAudience(client, ana, moment.id, "private"),
  );
  expect(await grants(moment.id)).toEqual([]);
});

test("keeps the share date when the audience stays", async () => {
  const ana = await newUser();
  const moment = await createMoment(ana, { ...input, audience: "circle" });
  const before = await grants(moment.id);
  await database.withTransaction((client) =>
    setAudience(client, ana, moment.id, "circle"),
  );
  const after = await grants(moment.id);
  expect(after).toEqual(before);
});

test("only the author changes the audience", async () => {
  const ana = await newUser();
  const bia = await newUser();
  await orchestrator.addToCircle(ana, bia);
  const moment = await createMoment(ana, { ...input, audience: "circle" });
  const before = await grants(moment.id);
  await expect(
    database.withTransaction((client) =>
      setAudience(client, bia, moment.id, "quintal"),
    ),
  ).rejects.toThrow(NotFoundError);
  expect(await grants(moment.id)).toEqual(before);
  expect((await readAudiences(bia, [moment.id])).size).toBe(0);
});

test("readAudiences handles an empty list", async () => {
  const ana = await newUser();
  expect((await readAudiences(ana, [])).size).toBe(0);
});

test("createMoment with an invalid audience creates nothing", async () => {
  const ana = await newUser();
  await expect(
    createMoment(ana, { ...input, audience: "public" }),
  ).rejects.toThrow(ValidationError);
  const rows = await database.query({
    text: "SELECT 1 FROM moments WHERE author_id = $1",
    values: [ana.id],
  });
  expect(rows.rowCount).toBe(0);
});
