import database from "infra/database";
import { createLocalStorage } from "infra/storage/local";
import { VARIANTS } from "lib/media";
import { createMoment, deleteMoment } from "models/moment";
import orchestrator from "tests/orchestrator";
import { uploadPhoto, uploadRaw } from "tests/fixtures/media-upload";
import { hasPrivateMetadata, photoWithGps } from "tests/fixtures/photos";

const ORIGIN = "http://localhost:3000";
const storage = createLocalStorage({
  baseUrl: process.env.BETTER_AUTH_URL!,
  secret: process.env.STORAGE_LOCAL_SECRET!,
});

const get = (id: string, variant: string, cookie?: string) =>
  fetch(`${ORIGIN}/api/v1/media/${id}/${variant}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

type Person = Awaited<ReturnType<typeof orchestrator.createUser>> & {
  cookie: string;
};
let ana: Person;
let bia: Person;
let photo: Buffer;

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
  photo = await photoWithGps({ orientation: 6 });
  expect(await hasPrivateMetadata(photo)).toBe(true);
});

afterAll(async () => {
  await storage.deletePrefix("raw/");
  await storage.deletePrefix("media/");
});

async function expectNotFound(response: Response) {
  expect(response.status).toBe(404);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("location")).toBeNull();
  return response.text();
}

test("the owner gets a 302 to a short signed URL that serves the image", async () => {
  const id = await uploadPhoto(ana.cookie, photo);
  const response = await get(id, "md", ana.cookie);
  expect(response.status).toBe(302);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  const location = response.headers.get("location")!;
  const exp = Number(new URL(location).searchParams.get("exp"));
  expect(exp * 1000 - Date.now()).toBeGreaterThan(4 * 60_000);
  expect(exp * 1000 - Date.now()).toBeLessThanOrEqual(5 * 60_000);

  const image = await fetch(location);
  expect(image.status).toBe(200);
  expect(image.headers.get("content-type")).toBe("image/webp");
  expect(image.headers.get("cache-control")).toBe("private, no-store");
});

test("no served image has GPS or other private metadata", async () => {
  const id = await uploadPhoto(ana.cookie, photo);
  expect(VARIANTS).toHaveLength(4);
  for (const variant of VARIANTS) {
    const redirect = await get(id, variant, ana.cookie);
    expect(redirect.status).toBe(302);
    const image = await fetch(redirect.headers.get("location")!, {
      redirect: "manual",
    });
    expect(image.status).toBe(200);
    const bytes = new Uint8Array(await image.arrayBuffer());
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(await hasPrivateMetadata(bytes)).toBe(false);
  }
});

test("another person gets 404 on every variant, with the same body as no session", async () => {
  const id = await uploadPhoto(ana.cookie, photo);
  const bodies: string[] = [];
  for (const variant of VARIANTS) {
    bodies.push(await expectNotFound(await get(id, variant, bia.cookie)));
    bodies.push(await expectNotFound(await get(id, variant)));
  }
  bodies.push(await expectNotFound(await get(id, "xl", ana.cookie)));
  bodies.push(await expectNotFound(await get("nao-e-uuid", "sm", ana.cookie)));
  bodies.push(
    await expectNotFound(
      await get("0b1b2f6e-5d1c-4c63-9c53-8f3d6a0f9e11", "sm", ana.cookie),
    ),
  );
  expect(new Set(bodies).size).toBe(1);
});

test("a pending photo is a 404, even for the owner", async () => {
  const id = await uploadRaw(ana.cookie, photo);
  await expectNotFound(await get(id, "sm", ana.cookie));
});

test("a photo linked to a deleted moment is a 404 for the owner too", async () => {
  const id = await uploadPhoto(ana.cookie, photo);
  const moment = await createMoment(ana, {
    kind: "thought",
    body: "Com foto.",
  });
  await database.query(
    "INSERT INTO moment_media (moment_id, media_id, position) VALUES ($1, $2, 0)",
    [moment.id, id],
  );
  expect((await get(id, "sm", ana.cookie)).status).toBe(302);
  expect((await get(id, "sm", bia.cookie)).status).toBe(404);
  await deleteMoment(ana, moment.id);
  await expectNotFound(await get(id, "sm", ana.cookie));
});

test("a loose photo is not a profile photo until it is set as the avatar", async () => {
  const id = await uploadPhoto(ana.cookie, photo, "avatar");
  // Solta e de outro propósito: nem o dono vê enquanto não é o avatar.
  await expectNotFound(await get(id, "sm", ana.cookie));
  await database.query("UPDATE users SET avatar_media_id = $2 WHERE id = $1", [
    ana.id,
    id,
  ]);
  expect((await get(id, "sm", ana.cookie)).status).toBe(302);
  // Foto de perfil é de todas as contas (decisão da pessoa dona).
  expect((await get(id, "sm", bia.cookie)).status).toBe(302);
});

test("a profile photo that was replaced is a 404 for the owner", async () => {
  const old = await uploadPhoto(ana.cookie, photo, "cover");
  const next = await uploadPhoto(ana.cookie, photo, "cover");
  await database.query("UPDATE users SET cover_media_id = $2 WHERE id = $1", [
    ana.id,
    old,
  ]);
  await database.query("UPDATE users SET cover_media_id = $2 WHERE id = $1", [
    ana.id,
    next,
  ]);
  await expectNotFound(await get(old, "sm", ana.cookie));
  expect((await get(next, "sm", ana.cookie)).status).toBe(302);
});

test("the owner without active consents gets 404", async () => {
  const dora = await person("dora@quintal.local");
  const id = await uploadPhoto(dora.cookie, photo);
  expect((await get(id, "sm", dora.cookie)).status).toBe(302);
  await database.query(
    "UPDATE consents SET revoked_at = now() WHERE user_id = $1",
    [dora.id],
  );
  await expectNotFound(await get(id, "sm", dora.cookie));
});

test("a photo linked to someone else's avatar is a 404 for the linker", async () => {
  const id = await uploadPhoto(ana.cookie, photo, "avatar");
  await database.query("UPDATE users SET avatar_media_id = $2 WHERE id = $1", [
    bia.id,
    id,
  ]);
  await expectNotFound(await get(id, "sm", bia.cookie));
  await expectNotFound(await get(id, "sm", ana.cookie));
});

test("a photo linked to someone else's moment is a 404 for both", async () => {
  const id = await uploadPhoto(ana.cookie, photo);
  const moment = await createMoment(bia, { kind: "thought", body: "De Bia." });
  await database.query(
    "INSERT INTO moment_media (moment_id, media_id, position) VALUES ($1, $2, 0)",
    [moment.id, id],
  );
  await expectNotFound(await get(id, "sm", bia.cookie));
  await expectNotFound(await get(id, "sm", ana.cookie));
});

test("a profile photo is seen by every account, not without a session, not in deletion", async () => {
  const eva = await person("eva@quintal.local");
  const fia = await person("fia@quintal.local");
  const id = await uploadPhoto(eva.cookie, photo, "avatar");
  await database.query("UPDATE users SET avatar_media_id = $2 WHERE id = $1", [
    eva.id,
    id,
  ]);
  expect((await get(id, "sm", fia.cookie)).status).toBe(302);
  await expectNotFound(await get(id, "sm"));
  await database.query(
    `INSERT INTO deletion_requests (user_id, scheduled_for)
     VALUES ($1, now() + interval '30 days')`,
    [eva.id],
  );
  await expectNotFound(await get(id, "sm", fia.cookie));
  expect((await get(id, "sm", eva.cookie)).status).toBe(302);
});
