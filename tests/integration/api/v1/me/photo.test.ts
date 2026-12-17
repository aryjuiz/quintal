import { createLocalStorage } from "infra/storage/local";
import { findProfilePhotos } from "models/profile-media";
import { uploadPhoto } from "tests/fixtures/media-upload";
import { photoWithGps } from "tests/fixtures/photos";
import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";
const storage = createLocalStorage({
  baseUrl: process.env.BETTER_AUTH_URL!,
  secret: process.env.STORAGE_LOCAL_SECRET!,
});

const put = (path: string, body: unknown, cookie?: string) =>
  fetch(`${ORIGIN}${path}`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

type Person = Awaited<ReturnType<typeof orchestrator.createUser>> & {
  cookie: string;
};
let ana: Person;
let bia: Person;
let bytes: Buffer;

async function person(email: string): Promise<Person> {
  const user = await orchestrator.createUser({ email });
  const session = await orchestrator.signInAs(email);
  await orchestrator.grantAllConsents(session.userId);
  return { ...user, cookie: session.cookie };
}

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  await storage.deletePrefix("raw/");
  await storage.deletePrefix("media/");
  ana = await person("ana@quintal.local");
  bia = await person("bia@quintal.local");
  bytes = await photoWithGps();
});

afterAll(async () => {
  await storage.deletePrefix("raw/");
  await storage.deletePrefix("media/");
});

test.each([
  ["/api/v1/me/photo", "avatar"],
  ["/api/v1/me/cover", "cover"],
] as const)("PUT %s sets, rejects and clears", async (path, purpose) => {
  const mine = await uploadPhoto(ana.cookie, bytes, purpose);
  const theirs = await uploadPhoto(bia.cookie, bytes, purpose);
  const wrongPurpose = await uploadPhoto(ana.cookie, bytes, "moment");
  const key = purpose === "avatar" ? "avatar" : "cover";

  const ok = await put(path, { mediaId: mine }, ana.cookie);
  expect(ok.status).toBe(204);
  expect(ok.headers.get("cache-control")).toBe("private, no-store");
  expect((await findProfilePhotos(ana, ana.id))[key]?.mediaId).toBe(mine);

  for (const mediaId of [theirs, wrongPurpose]) {
    const bad = await put(path, { mediaId }, ana.cookie);
    expect(bad.status).toBe(400);
    expect((await bad.json()).message).toBe("Foto inválida.");
  }
  for (const body of [{}, { mediaId: 3 }, [], "x"]) {
    const bad = await put(path, body, ana.cookie);
    expect(bad.status).toBe(400);
    expect((await bad.json()).message).toBe("Pedido inválido.");
  }
  expect((await findProfilePhotos(ana, ana.id))[key]?.mediaId).toBe(mine);

  expect((await put(path, { mediaId: null }, ana.cookie)).status).toBe(204);
  expect((await findProfilePhotos(ana, ana.id))[key]).toBeNull();
});

test("PUT with a session but without consents is 401", async () => {
  await orchestrator.createUser({ email: "cris@quintal.local" });
  const session = await orchestrator.signInAs("cris@quintal.local");
  for (const path of ["/api/v1/me/photo", "/api/v1/me/cover"]) {
    expect((await put(path, { mediaId: null }, session.cookie)).status).toBe(
      401,
    );
  }
});

test("PUT without a session is 401", async () => {
  expect((await put("/api/v1/me/photo", { mediaId: null })).status).toBe(401);
  expect((await put("/api/v1/me/cover", { mediaId: null })).status).toBe(401);
});
