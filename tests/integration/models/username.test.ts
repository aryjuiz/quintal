import database from "infra/database";
import {
  findPersonByUsername,
  findUsername,
  setUsername,
} from "models/username";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("a person chooses an @ and it is saved normalized", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await database.query({
    text: "UPDATE users SET username = NULL WHERE id = $1",
    values: [ana.id],
  });
  expect(await findUsername(ana)).toBeNull();
  expect(await setUsername(ana, " @Ana ")).toBe("ana");
  expect(await findUsername(ana)).toBe("ana");
});

test("usernames are unique regardless of case and spaces", async () => {
  const ana = await orchestrator.createUser({
    email: "ana2@quintal.local",
    username: "ana_dois",
  });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await expect(setUsername(bia, " @ANA_DOIS ")).rejects.toThrow(
    "Esse nome não está disponível.",
  );
  expect(await findUsername(ana)).toBe("ana_dois");
});

test("keeping your own name is not a clash, and changing frees the old one", async () => {
  const caio = await orchestrator.createUser({
    email: "caio@quintal.local",
    username: "caio",
  });
  const duda = await orchestrator.createUser({ email: "duda@quintal.local" });
  expect(await setUsername(caio, "caio")).toBe("caio");
  await setUsername(caio, "caio_novo");
  expect(await setUsername(duda, "caio")).toBe("caio");
});

test("a race on the same name is settled by the database", async () => {
  const eva = await orchestrator.createUser({ email: "eva@quintal.local" });
  const fabio = await orchestrator.createUser({ email: "fabio@quintal.local" });
  const results = await Promise.allSettled([
    setUsername(eva, "corrida"),
    setUsername(fabio, "corrida"),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const failed = results.find((r) => r.status === "rejected");
  expect((failed as PromiseRejectedResult).reason.message).toBe(
    "Esse nome não está disponível.",
  );
});

test("findPersonByUsername finds by normalized @ and returns null otherwise", async () => {
  const gabi = await orchestrator.createUser({
    email: "gabi@quintal.local",
    name: "Gabi",
    username: "gabi",
  });
  expect(await findPersonByUsername("@Gabi")).toEqual({
    id: gabi.id,
    name: "Gabi",
    username: "gabi",
  });
  expect(await findPersonByUsername("ninguem")).toBeNull();
  expect(await findPersonByUsername("??")).toBeNull();
});
