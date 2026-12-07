import { ValidationError } from "infra/errors";
import { createMoment, deleteMoment } from "models/moment";
import { searchMoments } from "models/search";
import orchestrator from "tests/orchestrator";

let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;
const bodies = async (q: string, viewer = ana) =>
  (await searchMoments(viewer, q)).map((moment) => moment.body);

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await createMoment(ana, {
    kind: "thought",
    body: "Primeira vez fazendo pão de fermentação natural.",
  });
  await createMoment(ana, {
    kind: "idea",
    body: "Ler os livros da estante antes de comprar outro.",
  });
  await createMoment(ana, {
    kind: "thought",
    body: "Fim de tarde.",
    song: {
      provider: "manual",
      providerId: null,
      title: "Clube da Esquina nº 2",
      artist: "Milton Nascimento",
      album: null,
      artworkUrl: null,
      url: null,
    },
  });
  const gone = await createMoment(ana, {
    kind: "thought",
    body: "Pão que apaguei.",
  });
  await deleteMoment(ana, gone.id);
  await createMoment(bia, { kind: "thought", body: "O pão da Bia." });
});

test("ignores accents and finds plurals", async () => {
  expect(await bodies("pao fermentacao")).toEqual([
    "Primeira vez fazendo pão de fermentação natural.",
  ]);
  expect(await bodies("PÃO")).toEqual([
    "Primeira vez fazendo pão de fermentação natural.",
  ]);
  expect(await bodies("livro")).toEqual([
    "Ler os livros da estante antes de comprar outro.",
  ]);
});

test("finds by the song of the moment", async () => {
  expect(await bodies("milton")).toEqual(["Fim de tarde."]);
});

test("never shows deleted moments or someone else's", async () => {
  expect(await bodies("pão", bia)).toEqual(["O pão da Bia."]);
  expect(await bodies("apaguei")).toEqual([]);
  expect(await bodies("Bia")).toEqual([]);
});

test.each(['"', "&", ":*", "!!!", "🍞", "   ", "", "<script>", "'; --"])(
  "does not break on %j",
  async (q) => {
    await expect(searchMoments(ana, q)).resolves.toEqual(expect.any(Array));
  },
);

test("trims the term and rejects more than 200 characters", async () => {
  expect(await bodies("  milton  ")).toEqual(["Fim de tarde."]);
  await expect(searchMoments(ana, "a".repeat(201))).rejects.toThrow(
    new ValidationError({ message: "Use até 200 caracteres na busca." }),
  );
  await expect(searchMoments(ana, "a".repeat(200))).resolves.toEqual([]);
});

test("respects the limit", async () => {
  const term = "pão or livro or milton";
  expect(await searchMoments(ana, term)).toHaveLength(3);
  expect(await searchMoments(ana, term, { limit: 1 })).toHaveLength(1);
});
