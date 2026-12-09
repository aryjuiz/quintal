import database from "infra/database";
import { createLocalStorage } from "infra/storage/local";
import orchestrator from "tests/orchestrator";
import { hasPrivateMetadata, photoWithGps } from "tests/fixtures/photos";
import { variantKey } from "models/media";

const ORIGIN = "http://localhost:3000";
const storage = createLocalStorage({
  baseUrl: process.env.BETTER_AUTH_URL!,
  secret: process.env.STORAGE_LOCAL_SECRET!,
});

const post = (path: string, body: unknown, cookie?: string) =>
  fetch(`${ORIGIN}${path}`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      ...(cookie ? { cookie } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const request = (body: unknown, cookie?: string) =>
  post("/api/v1/media/uploads", body, cookie);
const complete = (id: string, cookie?: string) =>
  post(`/api/v1/media/uploads/${id}/complete`, {}, cookie);

type Ticket = {
  id: string;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresAt: string;
};

async function ask(cookie: string, bytes: Uint8Array, type = "image/jpeg") {
  const response = await request(
    { purpose: "moment", type, size: bytes.byteLength },
    cookie,
  );
  expect(response.status).toBe(201);
  return (await response.json()) as Ticket;
}

async function upload(ticket: Ticket, bytes: Uint8Array) {
  return fetch(ticket.uploadUrl, {
    method: "PUT",
    headers: ticket.headers,
    body: Buffer.from(bytes),
  });
}

let ana: { cookie: string; userId: string };
let bia: { cookie: string; userId: string };

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  await storage.deletePrefix("raw/");
  await storage.deletePrefix("media/");
  await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.createUser({ email: "bia@quintal.local" });
  ana = await orchestrator.signInAs("ana@quintal.local");
  bia = await orchestrator.signInAs("bia@quintal.local");
  await orchestrator.grantAllConsents(ana.userId);
  await orchestrator.grantAllConsents(bia.userId);
});

afterAll(async () => {
  await storage.deletePrefix("raw/");
  await storage.deletePrefix("media/");
});

test("without a session: 401, on both routes", async () => {
  const asked = await request({
    purpose: "moment",
    type: "image/jpeg",
    size: 1,
  });
  expect(asked.status).toBe(401);
  const done = await complete("0b1b2f6e-5d1c-4c63-9c53-8f3d6a0f9e11");
  expect(done.status).toBe(401);
});

test("the full flow: ticket, direct PUT, complete", async () => {
  const photo = await photoWithGps();
  const asked = await request(
    { purpose: "moment", type: "image/jpeg", size: photo.byteLength },
    ana.cookie,
  );
  expect(asked.status).toBe(201);
  expect(asked.headers.get("cache-control")).toBe("private, no-store");
  const ticket = (await asked.json()) as Ticket;
  expect(ticket.headers["Content-Type"]).toBe("image/jpeg");
  const ttl = new Date(ticket.expiresAt).getTime() - Date.now();
  expect(ttl).toBeGreaterThan(9 * 60_000);
  expect(ttl).toBeLessThanOrEqual(10 * 60_000);

  const rawKey = `raw/${ana.userId}/${ticket.id}`;
  expect((await upload(ticket, photo)).status).toBe(200);
  expect(await storage.head(rawKey)).not.toBeNull();

  const done = await complete(ticket.id, ana.cookie);
  expect(done.status).toBe(200);
  expect(done.headers.get("cache-control")).toBe("private, no-store");
  const media = await done.json();
  expect(media).toMatchObject({ id: ticket.id, width: 600, height: 400 });
  expect(media.placeholder).toMatch(/^data:image\/webp;base64,/);

  expect(await storage.head(rawKey)).toBeNull();
  for (const [variant, ext] of [
    ["sm", "webp"],
    ["md", "webp"],
    ["lg", "webp"],
    ["original", "jpg"],
  ] as const) {
    const key = variantKey(ana.userId, ticket.id, variant, ext);
    const bytes = await storage.get(key);
    expect(bytes).not.toBeNull();
    expect(await hasPrivateMetadata(bytes!)).toBe(false);
  }

  // Segunda conclusão: o mesmo resultado, sem reprocessar.
  const again = await complete(ticket.id, ana.cookie);
  expect(again.status).toBe(200);
  expect(await again.json()).toEqual(media);
});

test("someone else, or an unknown id, gets 404", async () => {
  const photo = await photoWithGps();
  const ticket = await ask(ana.cookie, photo);
  await upload(ticket, photo);
  expect((await complete(ticket.id, bia.cookie)).status).toBe(404);
  expect(
    (await complete("0b1b2f6e-5d1c-4c63-9c53-8f3d6a0f9e11", ana.cookie)).status,
  ).toBe(404);
  expect((await complete("nao-e-uuid", ana.cookie)).status).toBe(404);
  // O dono ainda consegue concluir.
  expect((await complete(ticket.id, ana.cookie)).status).toBe(200);
});

describe("invalid requests", () => {
  test.each([
    ["a gif", { purpose: "moment", type: "image/gif", size: 1000 }],
    [
      "more than 40 MB",
      { purpose: "moment", type: "image/jpeg", size: 40 * 1024 * 1024 + 1 },
    ],
    ["a zero size", { purpose: "moment", type: "image/jpeg", size: 0 }],
    ["a fractional size", { purpose: "moment", type: "image/jpeg", size: 1.5 }],
    ["an unknown purpose", { purpose: "video", type: "image/jpeg", size: 10 }],
    ["not an object", "[]"],
    ["not JSON", "oi"],
  ])("%s is a 400", async (_name, body) => {
    const response = await request(body, ana.cookie);
    expect(response.status).toBe(400);
  });
});

test("a file larger than declared: 400 on complete, raw deleted", async () => {
  const photo = await photoWithGps();
  const ticket = await ask(ana.cookie, photo);
  const rawKey = `raw/${ana.userId}/${ticket.id}`;
  // O armazenamento local confere o tamanho no PUT; grava direto para simular.
  await storage.put(
    rawKey,
    new Uint8Array(Buffer.concat([photo, Buffer.alloc(100)])),
    "image/jpeg",
  );
  const done = await complete(ticket.id, ana.cookie);
  expect(done.status).toBe(400);
  expect(await storage.head(rawKey)).toBeNull();
  const rows = await database.query("SELECT 1 FROM media WHERE id = $1", [
    ticket.id,
  ]);
  expect(rows.rowCount).toBe(0);
});

test("bytes that are not an image: 400 and the pending row is gone", async () => {
  const junk = new Uint8Array(Buffer.from("isto não é uma imagem de verdade"));
  const ticket = await ask(ana.cookie, junk);
  expect((await upload(ticket, junk)).status).toBe(200);
  const done = await complete(ticket.id, ana.cookie);
  expect(done.status).toBe(400);
  expect((await done.json()).message).toBe("Não conseguimos ler essa foto.");
  const rows = await database.query("SELECT 1 FROM media WHERE id = $1", [
    ticket.id,
  ]);
  expect(rows.rowCount).toBe(0);
  expect(await storage.head(`raw/${ana.userId}/${ticket.id}`)).toBeNull();
});

test("completing before uploading is a 400 and keeps the ticket", async () => {
  const ticket = await ask(ana.cookie, new Uint8Array(10));
  expect((await complete(ticket.id, ana.cookie)).status).toBe(400);
  const rows = await database.query("SELECT 1 FROM media WHERE id = $1", [
    ticket.id,
  ]);
  expect(rows.rowCount).toBe(1);
});

describe("limits", () => {
  let carla: { cookie: string; userId: string };
  let davi: { cookie: string; userId: string };

  beforeAll(async () => {
    await orchestrator.createUser({ email: "carla@quintal.local" });
    await orchestrator.createUser({ email: "davi@quintal.local" });
    carla = await orchestrator.signInAs("carla@quintal.local");
    davi = await orchestrator.signInAs("davi@quintal.local");
    await orchestrator.grantAllConsents(carla.userId);
    await orchestrator.grantAllConsents(davi.userId);
  });

  test("the 61st request in an hour is a 429", async () => {
    await database.query(
      "INSERT INTO app_rate_limits (key, window_started_at, count) VALUES ($1, now(), 60)",
      [`media:${carla.userId}`],
    );
    const response = await request(
      { purpose: "moment", type: "image/jpeg", size: 100 },
      carla.cookie,
    );
    expect(response.status).toBe(429);
  });

  test("more than 20 pending of the same person is a 429", async () => {
    await database.query(
      `INSERT INTO media (owner_id, purpose, content_type, size_bytes)
       SELECT $1, 'moment', 'image/jpeg', 100 FROM generate_series(1, 20)`,
      [davi.userId],
    );
    const response = await request(
      { purpose: "moment", type: "image/jpeg", size: 100 },
      davi.cookie,
    );
    expect(response.status).toBe(429);
    // Pending dos outros não contam: a Bia ainda pede.
    const other = await request(
      { purpose: "moment", type: "image/jpeg", size: 100 },
      bia.cookie,
    );
    expect(other.status).toBe(201);
  });
});
