import { heicTo } from "heic-to/csp";
import {
  HEIC_FAILED,
  PhotoUploadError,
  prepareForUpload,
  sendPhoto,
  uploadPhoto,
  UPLOAD_FAILED,
} from "components/composer/upload-photo";

jest.mock("heic-to/csp", () => ({ heicTo: jest.fn() }));
const convert = heicTo as unknown as jest.Mock;

beforeEach(() => convert.mockReset());

const ID = "33333333-3333-4333-8333-333333333333";
const ready = {
  id: ID,
  width: 4000,
  height: 3000,
  placeholder: "data:image/webp;base64,AAAA",
  alt: null,
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const photo = () =>
  new File([new Uint8Array([1, 2, 3])], "praia.jpg", { type: "image/jpeg" });

type Call = { url: string; init: RequestInit };

function fakeFetch(responses: (Response | Error)[]) {
  const calls: Call[] = [];
  const impl = async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (!next || next instanceof Error) throw next ?? new Error("sem rede");
    return next;
  };
  return { impl: impl as unknown as typeof fetch, calls };
}

test("pede o ticket, sobe o arquivo e conclui, nessa ordem", async () => {
  const { impl, calls } = fakeFetch([
    json(201, {
      id: ID,
      uploadUrl: "https://bucket.example/raw?assinatura=1",
      headers: { "Content-Type": "image/jpeg" },
      expiresAt: "2026-12-10T12:00:00.000Z",
    }),
    new Response(null, { status: 200 }),
    json(200, ready),
  ]);
  const file = photo();

  await expect(uploadPhoto(file, impl)).resolves.toEqual(ready);

  expect(calls.map((c) => [c.init.method, c.url])).toEqual([
    ["POST", "/api/v1/media/uploads"],
    ["PUT", "https://bucket.example/raw?assinatura=1"],
    ["POST", `/api/v1/media/uploads/${ID}/complete`],
  ]);
  expect(JSON.parse(String(calls[0].init.body))).toEqual({
    purpose: "moment",
    type: "image/jpeg",
    size: 3,
  });
  expect(calls[1].init.headers).toEqual({ "Content-Type": "image/jpeg" });
  expect(calls[1].init.body).toBe(file);
  // O PUT vai ao bucket: nada de cookie do Quintal lá.
  expect(calls[1].init.credentials).toBe("omit");
});

test("um 4xx do Quintal mostra a mensagem dele", async () => {
  const { impl } = fakeFetch([
    json(400, {
      name: "ValidationError",
      message: "Use uma foto JPEG, PNG ou WebP.",
      status_code: 400,
    }),
  ]);
  await expect(uploadPhoto(photo(), impl)).rejects.toThrow(
    "Use uma foto JPEG, PNG ou WebP.",
  );
});

test("um 4xx na conclusão também mostra a mensagem", async () => {
  const { impl } = fakeFetch([
    json(201, { id: ID, uploadUrl: "https://bucket.example/raw", headers: {} }),
    new Response(null, { status: 200 }),
    json(400, { message: "A foto enviada não confere com o pedido." }),
  ]);
  await expect(uploadPhoto(photo(), impl)).rejects.toThrow(
    "A foto enviada não confere com o pedido.",
  );
});

test("rede, 5xx ou falha no bucket: a mensagem de tentar de novo", async () => {
  expect(UPLOAD_FAILED).toBe("A foto não subiu. Tente de novo.");

  const offline = fakeFetch([new TypeError("Failed to fetch")]);
  await expect(uploadPhoto(photo(), offline.impl)).rejects.toThrow(
    UPLOAD_FAILED,
  );

  const down = fakeFetch([json(500, { message: "Erro interno." })]);
  await expect(uploadPhoto(photo(), down.impl)).rejects.toThrow(UPLOAD_FAILED);

  const bucket = fakeFetch([
    json(201, { id: ID, uploadUrl: "https://bucket.example/raw", headers: {} }),
    new Response("<Error/>", { status: 403 }),
  ]);
  await expect(uploadPhoto(photo(), bucket.impl)).rejects.toThrow(
    UPLOAD_FAILED,
  );
});

test("um 4xx sem corpo legível cai na mensagem de tentar de novo", async () => {
  const { impl } = fakeFetch([new Response("<html>", { status: 413 })]);
  await expect(uploadPhoto(photo(), impl)).rejects.toThrow(UPLOAD_FAILED);
});

describe("prepareForUpload", () => {
  test("a JPEG comes back as the same file, without the converter", async () => {
    const file = photo();
    await expect(prepareForUpload(file)).resolves.toBe(file);
    expect(convert).not.toHaveBeenCalled();
  });

  test("a HEIC becomes a full JPEG at 0.95, with the .jpg name", async () => {
    const heic = new File([new Uint8Array([9])], "IMG_0001.HEIC", {
      type: "",
    });
    convert.mockResolvedValue(new Blob([new Uint8Array([1, 2])]));

    const jpeg = await prepareForUpload(heic);

    expect(convert).toHaveBeenCalledWith({
      blob: heic,
      type: "image/jpeg",
      quality: 0.95,
    });
    expect(jpeg.name).toBe("IMG_0001.jpg");
    expect(jpeg.type).toBe("image/jpeg");
    expect(jpeg.size).toBe(2);
  });

  test("a HEIC the converter cannot open becomes a message, never an upload", async () => {
    expect(HEIC_FAILED).toBe(
      "Não conseguimos abrir essa foto. Tente exportar como JPEG.",
    );
    convert.mockRejectedValue(new Error("libheif"));
    const heic = new File([new Uint8Array([9])], "a.heic", {
      type: "image/heic",
    });
    const attempt = prepareForUpload(heic);
    await expect(attempt).rejects.toBeInstanceOf(PhotoUploadError);
    await expect(attempt).rejects.toThrow(HEIC_FAILED);
  });
});

describe("sendPhoto", () => {
  const steps = (removedAt: "never" | "prepared" | "uploaded") => {
    let removed = false;
    const upload = jest.fn(async () => {
      if (removedAt === "uploaded") removed = true;
      return ready;
    });
    const prepare = jest.fn(async (file: File) => {
      if (removedAt === "prepared") removed = true;
      return file;
    });
    return { upload, prepare, isRemoved: () => removed };
  };

  test("a photo that arrives is ready", async () => {
    const { upload, prepare, isRemoved } = steps("never");
    await expect(
      sendPhoto(photo(), { isRemoved }, { prepare, upload }),
    ).resolves.toEqual({ status: "ready", photo: ready });
  });

  test("a photo taken out while it converted never uploads", async () => {
    const { upload, prepare, isRemoved } = steps("prepared");
    await expect(
      sendPhoto(photo(), { isRemoved }, { prepare, upload }),
    ).resolves.toEqual({ status: "removed" });
    expect(upload).not.toHaveBeenCalled();
  });

  test("a photo taken out while it uploaded is not ready", async () => {
    // Senão o aviso diria "Foto pronta." de uma foto que sumiu.
    const { upload, prepare, isRemoved } = steps("uploaded");
    await expect(
      sendPhoto(photo(), { isRemoved }, { prepare, upload }),
    ).resolves.toEqual({ status: "removed" });
  });

  test("a converted HEIC hands the JPEG over for the thumbnail", async () => {
    const heic = new File([new Uint8Array([9])], "a.heic", {
      type: "image/heic",
    });
    const jpeg = photo();
    const onConverted = jest.fn();
    await sendPhoto(
      heic,
      { isRemoved: () => false, onConverted },
      { prepare: async () => jpeg, upload: async () => ready },
    );
    expect(onConverted).toHaveBeenCalledWith(jpeg);
  });
});
