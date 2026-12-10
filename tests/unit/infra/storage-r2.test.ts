import { getStorage } from "infra/storage";
import { createR2Storage } from "infra/storage/r2";

const config = {
  endpoint: "https://conta123.r2.cloudflarestorage.com",
  bucket: "quintal-fotos",
  accessKeyId: "AKIAEXEMPLO",
  secretAccessKey: "segredo-de-teste",
};

afterEach(() => {
  jest.restoreAllMocks();
});

test("presignPut assina content-length, content-type e host, com a validade pedida", async () => {
  const storage = createR2Storage(config);
  const url = new URL(
    await storage.presignPut("raw/u1/m1", {
      contentType: "image/jpeg",
      size: 1234,
      expiresIn: 300,
    }),
  );
  expect(url.origin).toBe(config.endpoint);
  expect(url.pathname).toBe("/quintal-fotos/raw/u1/m1");
  expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
  expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe(
    "content-length;content-type;host",
  );
  expect(url.searchParams.get("X-Amz-Signature")).toBeTruthy();
});

test("presignGet manda response-cache-control e response-content-type", async () => {
  const storage = createR2Storage(config);
  const url = await storage.presignGet("media/u1/m1/md.webp", {
    expiresIn: 300,
    contentType: "image/webp",
  });
  expect(url).toContain("response-cache-control=private%2C%20no-store");
  const parsed = new URL(url);
  expect(parsed.searchParams.get("response-content-type")).toBe("image/webp");
  expect(parsed.searchParams.get("X-Amz-Expires")).toBe("300");
});

test("delete com 1.200 chaves faz dois POST ?delete, em lotes de 1.000", async () => {
  const fetchMock = jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response("<DeleteResult/>"));
  const storage = createR2Storage(config);
  const keys = Array.from({ length: 1200 }, (_, i) => `media/u1/m${i}/sm.webp`);
  await storage.delete(keys);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  for (const [input] of fetchMock.mock.calls) {
    const request = input as Request;
    expect(request.method).toBe("POST");
    expect(new URL(request.url).searchParams.has("delete")).toBe(true);
  }
  const bodies = await Promise.all(
    fetchMock.mock.calls.map(([input]) => (input as Request).text()),
  );
  expect(bodies[0].match(/<Key>/g)).toHaveLength(1000);
  expect(bodies[1].match(/<Key>/g)).toHaveLength(200);
});

test("delete sem chaves não chama a rede", async () => {
  const fetchMock = jest.spyOn(globalThis, "fetch");
  await createR2Storage(config).delete([]);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("getStorage com STORAGE_DRIVER=r2 diz qual variável falta, sem valores", () => {
  const env = {
    STORAGE_DRIVER: "r2",
    R2_PHOTOS_ENDPOINT: config.endpoint,
    R2_PHOTOS_BUCKET: config.bucket,
    R2_PHOTOS_ACCESS_KEY_ID: config.accessKeyId,
  };
  let message = "";
  try {
    getStorage(env);
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message).toContain("R2_PHOTOS_SECRET_ACCESS_KEY");
  expect(message).not.toContain(config.accessKeyId);
  expect(message).not.toContain(config.endpoint);
});

test("getStorage sem R2_PHOTOS_* e com STORAGE_DRIVER=r2 lança", () => {
  expect(() => getStorage({ STORAGE_DRIVER: "r2" })).toThrow(
    /R2_PHOTOS_ENDPOINT/,
  );
});

test("origin do R2 é a do endpoint", () => {
  expect(createR2Storage(config).origin()).toBe(config.endpoint);
});

test("deletePrefix lê duas páginas do ListObjectsV2, apaga as chaves (com & no XML) e devolve o total", async () => {
  const pages = [
    "<ListBucketResult><IsTruncated>true</IsTruncated>" +
      "<NextContinuationToken>tok&amp;1</NextContinuationToken>" +
      "<Contents><Key>media/u1/a&amp;b/sm.webp</Key></Contents>" +
      "<Contents><Key>media/u1/c/sm.webp</Key></Contents></ListBucketResult>",
    "<ListBucketResult><IsTruncated>false</IsTruncated>" +
      "<Contents><Key>media/u1/d/sm.webp</Key></Contents></ListBucketResult>",
  ];
  const listTokens: (string | null)[] = [];
  const deletedBodies: string[] = [];
  jest.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const request = input as Request;
    const url = new URL(request.url);
    if (request.method === "GET") {
      listTokens.push(url.searchParams.get("continuation-token"));
      return new Response(pages[listTokens.length - 1]);
    }
    deletedBodies.push(await request.text());
    return new Response("<DeleteResult/>");
  });
  const { deletePrefix } = createR2Storage(config);
  const total = await deletePrefix("media/u1/");
  expect(total).toBe(3);
  expect(listTokens).toEqual([null, "tok&1"]);
  expect(deletedBodies).toHaveLength(2);
  expect(deletedBodies[0]).toContain("<Key>media/u1/a&amp;b/sm.webp</Key>");
  expect(deletedBodies[0]).toContain("<Key>media/u1/c/sm.webp</Key>");
  expect(deletedBodies[1]).toContain("<Key>media/u1/d/sm.webp</Key>");
});

const r2Env = {
  STORAGE_DRIVER: "r2",
  R2_PHOTOS_ENDPOINT: config.endpoint,
  R2_PHOTOS_BUCKET: config.bucket,
  R2_PHOTOS_ACCESS_KEY_ID: config.accessKeyId,
  R2_PHOTOS_SECRET_ACCESS_KEY: config.secretAccessKey,
};

test("getStorage recusa R2_PHOTOS_ENDPOINT com caminho, http ou lixo, sem expor o valor", () => {
  for (const endpoint of [
    `${config.endpoint}/quintal-fotos`,
    "http://conta123.r2.cloudflarestorage.com",
    "conta123.r2.cloudflarestorage.com",
    ` ${config.endpoint}`,
  ]) {
    let message = "";
    try {
      getStorage({ ...r2Env, R2_PHOTOS_ENDPOINT: endpoint });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("R2_PHOTOS_ENDPOINT");
    expect(message).not.toContain("conta123");
  }
  expect(() => getStorage(r2Env)).not.toThrow();
  expect(() =>
    getStorage({ ...r2Env, R2_PHOTOS_ENDPOINT: `${config.endpoint}/` }),
  ).not.toThrow();
});

test("getStorage recusa STORAGE_DRIVER=local em produção, sem valores", () => {
  let message = "";
  try {
    getStorage({
      STORAGE_DRIVER: "local",
      STORAGE_LOCAL_SECRET: "segredo-xyz",
      BETTER_AUTH_URL: "http://localhost:3000",
      NODE_ENV: "production",
    });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message).toContain("STORAGE_DRIVER");
  expect(message).not.toContain("segredo-xyz");
});
