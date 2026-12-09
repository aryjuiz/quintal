import { createLocalStorage } from "infra/storage/local";

const baseUrl = process.env.BETTER_AUTH_URL!;
const storage = createLocalStorage({
  baseUrl,
  secret: process.env.STORAGE_LOCAL_SECRET!,
});
const bytes = new Uint8Array([1, 2, 3, 4, 5, 250, 251]);

afterAll(async () => {
  await storage.deletePrefix("teste-t1/");
});

async function put(key: string, body: Uint8Array = bytes) {
  const url = await storage.presignPut(key, {
    contentType: "image/jpeg",
    size: body.byteLength,
    expiresIn: 300,
  });
  return fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg" },
    body: Buffer.from(body),
  });
}

test("presignPut grava e presignGet devolve os mesmos bytes, sem cache", async () => {
  const key = "teste-t1/a/original.jpg";
  expect((await put(key)).status).toBe(200);
  const url = await storage.presignGet(key, {
    expiresIn: 300,
    contentType: "image/jpeg",
  });
  const response = await fetch(url);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("content-type")).toBe("image/jpeg");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  expect(await storage.get(key)).toEqual(bytes);
  expect(await storage.head(key)).toEqual({
    size: bytes.byteLength,
    contentType: "image/jpeg",
  });
});

test("assinatura alterada ou vencida dá 404", async () => {
  const key = "teste-t1/b/original.jpg";
  await put(key);
  const url = await storage.presignGet(key, {
    expiresIn: 300,
    contentType: "image/jpeg",
  });
  const adulterada = new URL(url);
  adulterada.searchParams.set("sig", "0".repeat(64));
  expect((await fetch(adulterada)).status).toBe(404);

  const vencida = await storage.presignGet(key, {
    expiresIn: -10,
    contentType: "image/jpeg",
  });
  expect((await fetch(vencida)).status).toBe(404);

  const trocadaDeMetodo = new URL(url);
  expect(
    (await fetch(trocadaDeMetodo, { method: "PUT", body: "x" })).status,
  ).toBe(404);
});

test("PUT com tamanho diferente do assinado dá 404 e não grava", async () => {
  const key = "teste-t1/c/original.jpg";
  const url = await storage.presignPut(key, {
    contentType: "image/jpeg",
    size: 3,
    expiresIn: 300,
  });
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg" },
    body: Buffer.from(bytes),
  });
  expect(response.status).toBe(404);
  expect(await storage.head(key)).toBeNull();
});

test("chave com .. é recusada", async () => {
  const response = await fetch(
    `${baseUrl}/api/v1/dev/storage/teste-t1/..%2F..%2Fx`,
  );
  expect(response.status).toBe(404);
  await expect(storage.get("teste-t1/../x")).rejects.toThrow();
});

test("delete ignora chave inexistente e deletePrefix apaga só o prefixo", async () => {
  await put("teste-t1/u1/m1/sm.webp");
  await put("teste-t1/u1/m2/sm.webp");
  await put("teste-t1/u2/m1/sm.webp");
  await storage.delete(["teste-t1/nao-existe"]);
  expect(await storage.deletePrefix("teste-t1/u1/")).toBe(2);
  expect(await storage.get("teste-t1/u1/m1/sm.webp")).toBeNull();
  expect(await storage.get("teste-t1/u1/m2/sm.webp")).toBeNull();
  expect(await storage.get("teste-t1/u2/m1/sm.webp")).not.toBeNull();
  await storage.delete(["teste-t1/u2/m1/sm.webp"]);
  expect(await storage.head("teste-t1/u2/m1/sm.webp")).toBeNull();
});

test("origin é null no local", () => {
  expect(storage.origin()).toBeNull();
});
