import { needsHeicConversion } from "lib/photo-upload";

/** A foto pronta, como a conclusão do upload devolve. */
export type UploadedPhoto = {
  id: string;
  width: number;
  height: number;
  placeholder: string;
  alt: string | null;
};

type Ticket = {
  id: string;
  uploadUrl: string;
  headers: Record<string, string>;
};

export const UPLOAD_FAILED = "A foto não subiu. Tente de novo.";
export const HEIC_FAILED = "Não conseguimos ler essa foto.";

/** Erro com uma frase pronta para a pessoa ler. */
export class PhotoUploadError extends Error {}

/**
 * Lê a resposta do Quintal: um 4xx traz a frase do servidor (tipo, tamanho,
 * limite de envios); rede, 5xx ou corpo ilegível pedem para tentar de novo.
 */
async function fromQuintal<T>(response: Response): Promise<T> {
  if (response.ok) return (await response.json()) as T;
  if (response.status >= 400 && response.status < 500) {
    const body: unknown = await response.json().catch(() => null);
    const message =
      body && typeof body === "object" && "message" in body
        ? (body as { message: unknown }).message
        : null;
    if (typeof message === "string" && message !== "") {
      throw new PhotoUploadError(message);
    }
  }
  throw new PhotoUploadError(UPLOAD_FAILED);
}

async function send(
  fetcher: typeof fetch,
  url: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await fetcher(url, init);
  } catch {
    throw new PhotoUploadError(UPLOAD_FAILED);
  }
}

/**
 * Sobe uma foto: pede o ticket, manda o arquivo direto para o armazenamento
 * pela URL pré-assinada e conclui (o Quintal processa e devolve a foto
 * pronta). O PUT vai sem cookie: o bucket não é o Quintal.
 */
export async function uploadPhoto(
  file: File,
  fetcher: typeof fetch = fetch,
): Promise<UploadedPhoto> {
  const ticket = await fromQuintal<Ticket>(
    await send(fetcher, "/api/v1/media/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purpose: "moment",
        type: file.type,
        size: file.size,
      }),
    }),
  );

  const put = await send(fetcher, ticket.uploadUrl, {
    method: "PUT",
    headers: ticket.headers,
    body: file,
    credentials: "omit",
  });
  if (!put.ok) throw new PhotoUploadError(UPLOAD_FAILED);

  return fromQuintal<UploadedPhoto>(
    await send(
      fetcher,
      `/api/v1/media/uploads/${encodeURIComponent(ticket.id)}/complete`,
      { method: "POST" },
    ),
  );
}

/**
 * HEIC e HEIF viram JPEG (qualidade 0,95, resolução inteira) antes de subir.
 * O conversor só é baixado quando aparece um HEIC. A versão `csp` do heic-to
 * não usa eval: roda num worker criado de um `blob:` da própria página.
 */
export async function prepareForUpload(file: File): Promise<File> {
  if (!needsHeicConversion(file)) return file;
  try {
    const { heicTo } = await import("heic-to/csp");
    const jpeg = await heicTo({
      blob: file,
      type: "image/jpeg",
      quality: 0.95,
    });
    const name = file.name.replace(/\.hei[cf]$/i, "") || "foto";
    return new File([jpeg], `${name}.jpg`, { type: "image/jpeg" });
  } catch {
    throw new PhotoUploadError(HEIC_FAILED);
  }
}
