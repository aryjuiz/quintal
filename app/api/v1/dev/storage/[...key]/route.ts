import { verifyLocalSignature } from "infra/storage/local";
import { getStorage } from "infra/storage";
import { assertValidKey } from "infra/storage/keys";

/**
 * Rota só de dev e testes: faz o papel do R2 para o driver local. Fora do
 * driver `local`, ou em produção, não existe (404).
 */

type Context = { params: Promise<{ key: string[] }> };

const notFound = () => new Response(null, { status: 404 });

function enabled(): boolean {
  return (
    process.env.STORAGE_DRIVER === "local" &&
    process.env.NODE_ENV !== "production" &&
    Boolean(process.env.STORAGE_LOCAL_SECRET)
  );
}

async function resolve(
  request: Request,
  { params }: Context,
  method: "GET" | "PUT",
) {
  if (!enabled()) return null;
  const key = (await params).key.join("/");
  try {
    assertValidKey(key);
  } catch {
    return null;
  }
  const query = new URL(request.url).searchParams;
  const signed = {
    method,
    key,
    exp: Number(query.get("exp")),
    contentType: query.get("ct") ?? "",
    size: Number(query.get("size")),
  };
  const ok = verifyLocalSignature(
    process.env.STORAGE_LOCAL_SECRET!,
    signed,
    query.get("sig") ?? "",
  );
  return ok ? signed : null;
}

export async function GET(request: Request, context: Context) {
  const signed = await resolve(request, context, "GET");
  if (!signed) return notFound();
  const bytes = await getStorage().get(signed.key);
  if (!bytes) return notFound();
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": signed.contentType,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "private, no-store",
    },
  });
}

export async function PUT(request: Request, context: Context) {
  const signed = await resolve(request, context, "PUT");
  if (!signed) return notFound();
  const declared = Number(request.headers.get("content-length"));
  if (declared !== signed.size) return notFound();
  if (request.headers.get("content-type") !== signed.contentType) {
    return notFound();
  }
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength !== signed.size) return notFound();
  await getStorage().put(signed.key, body, signed.contentType);
  return new Response(null, { status: 200 });
}
