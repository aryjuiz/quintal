import sharp from "sharp";
import { ValidationError } from "infra/errors";
import { VARIANT_SIZES, type MediaVariant } from "lib/media";

export type ProcessedPhoto = {
  width: number;
  height: number; // do original, já de pé
  placeholder: string; // "data:image/webp;base64,..."
  files: {
    variant: MediaVariant;
    bytes: Uint8Array;
    contentType: string;
    ext: "webp" | "jpg";
  }[];
};

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "heif"]);
const MAX_INPUT_PIXELS = 50_000_000;
const WEBP_QUALITY = { sm: 80, md: 82, lg: 85 } as const;
const PLACEHOLDER_SIZE = 16;

function unreadable() {
  return new ValidationError({ message: "Não conseguimos ler essa foto." });
}

/**
 * Transforma os bytes enviados nas variantes servidas. Nada do que sai leva
 * EXIF, XMP, IPTC nem GPS: o sharp só repassa o perfil de cor (ICC).
 */
export async function processPhoto(input: Uint8Array): Promise<ProcessedPhoto> {
  try {
    const source = Buffer.from(input);
    const open = () =>
      sharp(source, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });

    const meta = await open().metadata();
    if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) throw unreadable();
    if ((meta.pages ?? 1) > 1) throw unreadable();

    let base = open().rotate().keepIccProfile();
    if (meta.hasAlpha) base = base.flatten({ background: "#fff" });

    const original = await base
      .clone()
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });

    const files: ProcessedPhoto["files"] = [
      {
        variant: "original",
        bytes: new Uint8Array(original.data),
        contentType: "image/jpeg",
        ext: "jpg",
      },
    ];

    for (const variant of ["sm", "md", "lg"] as const) {
      const size = VARIANT_SIZES[variant];
      const data = await base
        .clone()
        .resize({
          width: size,
          height: size,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: WEBP_QUALITY[variant] })
        .toBuffer();
      files.push({
        variant,
        bytes: new Uint8Array(data),
        contentType: "image/webp",
        ext: "webp",
      });
    }

    // Sem keepIccProfile: o sharp converte para sRGB e não embute perfil, para
    // o data URL caber no limite mesmo com um perfil de câmera grande.
    let preview = open().rotate();
    if (meta.hasAlpha) preview = preview.flatten({ background: "#fff" });
    const tiny = await preview
      .resize({
        width: PLACEHOLDER_SIZE,
        height: PLACEHOLDER_SIZE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 40 })
      .toBuffer();

    return {
      width: original.info.width,
      height: original.info.height,
      placeholder: `data:image/webp;base64,${tiny.toString("base64")}`,
      files,
    };
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw unreadable();
  }
}
