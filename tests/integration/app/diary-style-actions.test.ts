import { redirect } from "next/navigation";
import { updateDiaryStyleAction } from "app/(app)/eu/actions";
import { findDiaryStyle } from "models/diary-style";
import { requireConsentedViewer, type Viewer } from "models/session";
import orchestrator from "tests/orchestrator";

jest.mock("models/session", () => ({ requireConsentedViewer: jest.fn() }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

let ana: Viewer;

const form = (cor: string, capa: string, letra: string) => {
  const data = new FormData();
  data.set("cor", cor);
  data.set("capa", capa);
  data.set("letra", letra);
  return data;
};

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  jest.mocked(requireConsentedViewer).mockResolvedValue(ana);
  jest.mocked(redirect).mockClear();
});

test("saves the choice and says so", async () => {
  expect(
    await updateDiaryStyleAction(
      { ok: true },
      form("ameixa", "pauta", "maquina"),
    ),
  ).toEqual({ ok: true, saved: true });
  expect(await findDiaryStyle(ana, ana.id)).toEqual({
    cor: "ameixa",
    capa: "pauta",
    letra: "maquina",
  });
});

test("an option outside the lists is refused and nothing changes", async () => {
  expect(
    await updateDiaryStyleAction(
      { ok: true },
      form("vermelho", "lisa", "livro"),
    ),
  ).toEqual({ ok: false, message: "Escolha uma das opções." });
  expect(await findDiaryStyle(ana, ana.id)).toEqual({
    cor: "cafe",
    capa: "lisa",
    letra: "livro",
  });
});

test("a missing field is refused too", async () => {
  const data = new FormData();
  data.set("cor", "cafe");
  expect(await updateDiaryStyleAction({ ok: true }, data)).toEqual({
    ok: false,
    message: "Escolha uma das opções.",
  });
});

test("without a session it redirects like the other actions", async () => {
  jest.mocked(requireConsentedViewer).mockImplementation(() => {
    redirect("/entrar");
    throw new Error("unreachable");
  });
  await expect(
    updateDiaryStyleAction({ ok: true }, form("cafe", "lisa", "livro")),
  ).rejects.toThrow("NEXT_REDIRECT");
});
