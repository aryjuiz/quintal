import { MEDIA_PER_MOMENT, PHOTO_MAX_BYTES, PHOTO_TYPES } from "lib/media";

/** Funções puras do composer para as fotos escolhidas, antes de qualquer envio. */

export type PickedProblem = "type" | "size" | "count";

export const PICKED_MESSAGES: Record<PickedProblem, string> = {
  type: "Use fotos em JPEG, PNG, WebP ou HEIC.",
  size: "Essa foto passou de 40 MB.",
  count: `Cabem até ${MEDIA_PER_MOMENT} fotos num momento.`,
};

const HEIC_TYPES = ["image/heic", "image/heif"];
const HEIC_NAME = /\.hei[cf]$/i;

/**
 * HEIC e HEIF viram JPEG no navegador antes de subir. Alguns navegadores não
 * dizem o tipo desses arquivos: aí vale a extensão.
 */
export function needsHeicConversion(file: {
  type: string;
  name: string;
}): boolean {
  if (HEIC_TYPES.includes(file.type)) return true;
  return file.type === "" && HEIC_NAME.test(file.name);
}

function accepted(file: { type: string; name: string }): boolean {
  return (
    (PHOTO_TYPES as readonly string[]).includes(file.type) ||
    needsHeicConversion(file)
  );
}

/**
 * Separa as fotos que podem subir, na ordem da escolha, de quem não cabe:
 * tipo errado, mais de 40 MB ou além das quatro do momento (`already` conta as
 * que o momento já tem). O problema devolvido é o primeiro encontrado.
 */
export function checkPickedFiles<
  T extends { type: string; name: string; size: number },
>(files: T[], already: number): { ok: T[]; problem: PickedProblem | null } {
  const ok: T[] = [];
  let problem: PickedProblem | null = null;
  for (const file of files) {
    const found: PickedProblem | null = !accepted(file)
      ? "type"
      : file.size > PHOTO_MAX_BYTES
        ? "size"
        : already + ok.length >= MEDIA_PER_MOMENT
          ? "count"
          : null;
    if (found) problem ??= found;
    else ok.push(file);
  }
  return { ok, problem };
}
