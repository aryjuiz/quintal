import database from "infra/database";
import { ValidationError } from "infra/errors";
import { findProfile, updateProfile } from "models/profile";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("the profile is trimmed and saved", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await updateProfile(ana, {
    name: "  Ana  ",
    diaryTitle: " Cadernos ",
    bio: " Leio devagar. ",
  });
  const saved = await database.query({
    text: "SELECT name, diary_title, bio FROM users WHERE id = $1",
    values: [ana.id],
  });
  expect(saved.rows[0]).toEqual({
    name: "Ana",
    diary_title: "Cadernos",
    bio: "Leio devagar.",
  });
});

test("the profile refuses names, titles and bios out of bounds", async () => {
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await expect(updateProfile(bia, { name: "   " })).rejects.toThrow(
    new ValidationError({ message: "Use de 1 a 60 caracteres no nome." }),
  );
  await expect(updateProfile(bia, { name: "a".repeat(61) })).rejects.toThrow(
    "Use de 1 a 60 caracteres no nome.",
  );
  await expect(
    updateProfile(bia, { name: "Bia", diaryTitle: "t".repeat(61) }),
  ).rejects.toThrow("Use até 60 caracteres no título.");
  await expect(
    updateProfile(bia, { name: "Bia", bio: "b".repeat(161) }),
  ).rejects.toThrow("Use até 160 caracteres na bio.");
});

test("a profile change only touches the viewer", async () => {
  const caio = await orchestrator.createUser({
    email: "caio@quintal.local",
    name: "Caio",
  });
  const davi = await orchestrator.createUser({
    email: "davi@quintal.local",
    name: "Davi",
  });
  await updateProfile(caio, { name: "Caio Novo" });
  const other = await database.query({
    text: "SELECT name FROM users WHERE id = $1",
    values: [davi.id],
  });
  expect(other.rows[0].name).toBe("Davi");
});

test("each person reads only their own profile", async () => {
  const fabi = await orchestrator.createUser({
    email: "fabi@quintal.local",
    name: "Fabi",
    username: "fabi",
  });
  const edu = await orchestrator.createUser({ email: "edu@quintal.local" });
  await updateProfile(fabi, { name: "Fabi", bio: "Só a bio." });
  expect(await findProfile(fabi)).toEqual({
    name: "Fabi",
    username: "fabi",
    diaryTitle: null,
    bio: "Só a bio.",
  });
  expect((await findProfile(edu)).bio).toBeNull();
});

test("the profile brings the @ when there is one, and null before it is chosen", async () => {
  const gil = await orchestrator.createUser({
    email: "gil@quintal.local",
    username: "gil_lendo",
  });
  expect((await findProfile(gil)).username).toBe("gil_lendo");
  await database.query({
    text: "UPDATE users SET username = NULL WHERE id = $1",
    values: [gil.id],
  });
  expect((await findProfile(gil)).username).toBeNull();
});
