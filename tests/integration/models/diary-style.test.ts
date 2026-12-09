import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import { ESTILO_PADRAO } from "lib/diario";
import { findDiaryStyle, updateDiaryStyle } from "models/diary-style";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("without a choice the diary has the default style", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  expect(await findDiaryStyle(ana, ana.id)).toEqual(ESTILO_PADRAO);
});

test("the style is saved and read back", async () => {
  const caio = await orchestrator.createUser({ email: "caio@quintal.local" });
  await updateDiaryStyle(caio, {
    cor: "oliva",
    capa: "pontilhado",
    letra: "legivel",
  });
  expect(await findDiaryStyle(caio, caio.id)).toEqual({
    cor: "oliva",
    capa: "pontilhado",
    letra: "legivel",
  });
});

test("an invalid value saves nothing", async () => {
  const davi = await orchestrator.createUser({ email: "davi@quintal.local" });
  await expect(
    updateDiaryStyle(davi, { cor: "ameixa", capa: "pauta", letra: "comic" }),
  ).rejects.toThrow(
    new ValidationError({ message: "Escolha uma das opções." }),
  );
  expect(await findDiaryStyle(davi, davi.id)).toEqual(ESTILO_PADRAO);
});

test("someone else cannot read the style", async () => {
  const ana = await orchestrator.createUser({ email: "ana2@quintal.local" });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await expect(findDiaryStyle(bia, ana.id)).rejects.toThrow(NotFoundError);
});

test("the database refuses a font outside the list", async () => {
  const eva = await orchestrator.createUser({ email: "eva@quintal.local" });
  await expect(
    database.query({
      text: "UPDATE users SET diary_font = 'comic' WHERE id = $1",
      values: [eva.id],
    }),
  ).rejects.toThrow();
});
