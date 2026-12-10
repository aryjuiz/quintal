import sharp from "sharp";
import { processPhoto } from "infra/media/process-photo";
import { ValidationError } from "infra/errors";
import {
  hasPrivateMetadata,
  photoWithGps,
  pngWithAlpha,
} from "tests/fixtures/photos";

const MESSAGE = "Não conseguimos ler essa foto.";

function file(
  result: Awaited<ReturnType<typeof processPhoto>>,
  variant: string,
) {
  const found = result.files.find((f) => f.variant === variant);
  if (!found) throw new Error(`sem a variante ${variant}`);
  return found;
}

async function size(bytes: Uint8Array) {
  const { width, height } = await sharp(Buffer.from(bytes)).metadata();
  return { width, height };
}

describe("processPhoto", () => {
  test("nenhum arquivo servido tem EXIF, XMP, IPTC ou GPS", async () => {
    const input = await photoWithGps();
    expect(await hasPrivateMetadata(input)).toBe(true);

    const result = await processPhoto(input);

    expect(result.files.map((f) => f.variant).sort()).toEqual([
      "lg",
      "md",
      "original",
      "sm",
    ]);
    for (const f of result.files) {
      expect(await hasPrivateMetadata(f.bytes)).toBe(false);
    }
  });

  test("gira a foto de pé e devolve as dimensões do original já girado", async () => {
    const input = await photoWithGps({
      orientation: 6,
      width: 600,
      height: 400,
    });

    const result = await processPhoto(input);

    expect(result.width).toBe(400);
    expect(result.height).toBe(600);
    for (const f of result.files) {
      const { width, height } = await size(f.bytes);
      expect(height!).toBeGreaterThan(width!);
    }
  });

  test("redimensiona no maior lado e mantém o original", async () => {
    const result = await processPhoto(
      await photoWithGps({ width: 6000, height: 4000 }),
    );

    expect(await size(file(result, "sm").bytes)).toEqual({
      width: 480,
      height: 320,
    });
    expect(await size(file(result, "md").bytes)).toEqual({
      width: 1280,
      height: 853,
    });
    expect(await size(file(result, "lg").bytes)).toEqual({
      width: 2560,
      height: 1707,
    });
    expect(await size(file(result, "original").bytes)).toEqual({
      width: 6000,
      height: 4000,
    });
    expect(result.width).toBe(6000);
    expect(result.height).toBe(4000);
  });

  test("nunca amplia uma foto pequena", async () => {
    const result = await processPhoto(
      await photoWithGps({ width: 800, height: 600 }),
    );

    for (const f of result.files) {
      const { width, height } = await size(f.bytes);
      expect(Math.max(width!, height!)).toBeLessThanOrEqual(800);
    }
  });

  test("variantes de tela são WebP e o original é JPEG", async () => {
    const result = await processPhoto(await photoWithGps());

    for (const v of ["sm", "md", "lg"]) {
      expect(file(result, v).contentType).toBe("image/webp");
      expect(file(result, v).ext).toBe("webp");
    }
    expect(file(result, "original").contentType).toBe("image/jpeg");
    expect(file(result, "original").ext).toBe("jpg");
  });

  test("PNG com transparência vira JPEG sobre branco", async () => {
    const result = await processPhoto(await pngWithAlpha());
    const original = file(result, "original");

    const { data, info } = await sharp(Buffer.from(original.bytes))
      .raw()
      .toBuffer({ resolveWithObject: true });

    expect((await sharp(Buffer.from(original.bytes)).metadata()).format).toBe(
      "jpeg",
    );
    const i = (5 * info.width + 5) * info.channels;
    expect(data[i]).toBeGreaterThan(245);
    expect(data[i + 1]).toBeGreaterThan(245);
    expect(data[i + 2]).toBeGreaterThan(245);
  });

  test("a prévia é um WebP embutido e curto", async () => {
    const result = await processPhoto(await photoWithGps());

    expect(result.placeholder.startsWith("data:image/webp;base64,")).toBe(true);
    expect(result.placeholder.length).toBeLessThan(2000);
  });

  test("a prévia sai sem perfil de cor e o original o mantém", async () => {
    const input = await sharp(await photoWithGps())
      .withIccProfile("p3")
      .jpeg()
      .toBuffer();
    expect((await sharp(input).metadata()).icc).toBeDefined();

    const result = await processPhoto(input);

    const base64 = result.placeholder.split(",")[1];
    const preview = await sharp(Buffer.from(base64, "base64")).metadata();
    expect(preview.icc).toBeUndefined();
    expect(result.placeholder.length).toBeLessThan(2000);
    const original = await sharp(
      Buffer.from(file(result, "original").bytes),
    ).metadata();
    expect(original.icc).toBeDefined();
  });

  test("recusa bytes que não são imagem", async () => {
    const error = await processPhoto(Buffer.from("isto não é uma foto")).then(
      () => null,
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toBe(MESSAGE);
  });

  test("recusa GIF animado", async () => {
    const gif = await sharp(Buffer.alloc(10 * 20 * 3, 128), {
      raw: { width: 10, height: 20, channels: 3 },
    })
      .gif()
      .toBuffer();

    await expect(processPhoto(gif)).rejects.toThrow(MESSAGE);
    await expect(processPhoto(gif)).rejects.toBeInstanceOf(ValidationError);
  });

  test("recusa imagem acima de 50 megapixels", async () => {
    const big = await sharp({
      create: {
        width: 8000,
        height: 6500,
        channels: 3,
        background: { r: 1, g: 2, b: 3 },
      },
    })
      .png()
      .toBuffer();

    const error = await processPhoto(big).then(
      () => null,
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toBe(MESSAGE);
  });
});
