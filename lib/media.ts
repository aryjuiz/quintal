export const MEDIA_PER_MOMENT = 4;
/** A URL assinada do bucket vale 5 minutos. */
export const SIGNED_URL_SECONDS = 300;
export const PHOTO_MAX_BYTES = 40 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type MediaVariant = "sm" | "md" | "lg" | "original";
export type MediaPurpose = "moment" | "avatar" | "cover";

/** Maior lado, em pixels, de cada variante de tela (o original não tem limite). */
export const VARIANT_SIZES = { sm: 480, md: 1280, lg: 2560 } as const;

export const VARIANTS: readonly MediaVariant[] = ["sm", "md", "lg", "original"];

/**
 * Rota estável da imagem; quem lê passa pela checagem de acesso. Fica aqui (e
 * não no model) para o composer e o diário usarem sem puxar o banco.
 */
export function mediaPath(id: string, variant: MediaVariant): string {
  return `/api/v1/media/${id}/${variant}`;
}
