import sharp from "sharp";

type PhotoOptions = {
  orientation?: 1 | 6 | 8;
  width?: number;
  height?: number;
};

/** JPEG com EXIF de orientação e de GPS (IFD3), como sai de um celular. */
export async function photoWithGps(opts: PhotoOptions = {}): Promise<Buffer> {
  const { orientation = 1, width = 600, height = 400 } = opts;
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 90, b: 40 },
    },
  })
    .withExif({
      IFD0: { Make: "Camera" },
      IFD3: {
        GPSLatitudeRef: "S",
        GPSLatitude: "23/1 33/1 0/1",
        GPSLongitudeRef: "W",
        GPSLongitude: "46/1 38/1 0/1",
      },
    })
    .withMetadata({ orientation })
    .jpeg()
    .toBuffer();
}

/** PNG 40 × 40 em que o quadrante de cima à esquerda é transparente. */
export async function pngWithAlpha(): Promise<Buffer> {
  const size = 40;
  const raw = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const transparent = x < size / 2 && y < size / 2;
      raw[i] = 20;
      raw[i + 1] = 60;
      raw[i + 2] = 160;
      raw[i + 3] = transparent ? 0 : 255;
    }
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer();
}

/** Verdadeiro se a imagem carrega EXIF, XMP, IPTC ou traço de GPS. */
export async function hasPrivateMetadata(bytes: Uint8Array): Promise<boolean> {
  const buffer = Buffer.from(bytes);
  const meta = await sharp(buffer).metadata();
  if (meta.exif || meta.xmp || meta.iptc) return true;
  return buffer.includes("Exif\0\0", 0, "latin1") || buffer.includes("GPS");
}
