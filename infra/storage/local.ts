import { createHmac, timingSafeEqual } from "node:crypto";
import {
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { assertValidKey } from "infra/storage/keys";
import type { Storage } from "infra/storage";

export type LocalConfig = {
  /** Origem absoluta do app (BETTER_AUTH_URL), para as URLs assinadas. */
  baseUrl: string;
  secret: string;
  /** Padrão: `<process.cwd()>/.storage`. */
  root?: string;
};

export const LOCAL_ROUTE = "/api/v1/dev/storage";

type Signed = {
  method: "GET" | "PUT";
  key: string;
  exp: number;
  contentType: string;
  size: number;
};

/** HMAC-SHA256 de `método|key|exp`, com tipo e tamanho junto (o PUT confere os dois). */
function sign(secret: string, { method, key, exp, contentType, size }: Signed) {
  return createHmac("sha256", secret)
    .update(`${method}|${key}|${exp}|${contentType}|${size}`)
    .digest("hex");
}

/** Confere assinatura e validade de uma URL do driver local (usado pela rota de dev). */
export function verifyLocalSignature(
  secret: string,
  signed: Signed,
  signature: string,
  now: number = Date.now(),
): boolean {
  if (!Number.isFinite(signed.exp) || signed.exp * 1000 < now) return false;
  const expected = Buffer.from(sign(secret, signed), "hex");
  const received = Buffer.from(signature, "hex");
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

/**
 * Driver de dev e testes: grava em `<raiz>/data/<key>` e o tipo em
 * `<raiz>/meta/<key>`. As URLs assinadas apontam para a rota de dev.
 */
export function createLocalStorage(config: LocalConfig): Storage {
  const root = config.root ?? path.join(process.cwd(), ".storage");
  const dataRoot = path.join(root, "data");
  const metaRoot = path.join(root, "meta");
  const baseUrl = config.baseUrl.replace(/\/+$/, "");

  function fileOf(base: string, key: string): string {
    assertValidKey(key);
    const resolved = path.resolve(base, key);
    if (!resolved.startsWith(base + path.sep)) {
      throw new Error("Chave de armazenamento inválida.");
    }
    return resolved;
  }

  async function exists(file: string): Promise<boolean> {
    return stat(file).then(
      (s) => s.isFile(),
      () => false,
    );
  }

  async function walk(dir: string, prefix = ""): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    const keys: string[] = [];
    for (const entry of entries) {
      const key = prefix + entry.name;
      if (entry.isDirectory())
        keys.push(...(await walk(path.join(dir, entry.name), `${key}/`)));
      else keys.push(key);
    }
    return keys;
  }

  async function remove(key: string): Promise<boolean> {
    const had = await exists(fileOf(dataRoot, key));
    await rm(fileOf(dataRoot, key), { force: true });
    await rm(fileOf(metaRoot, key), { force: true });
    return had;
  }

  function url(signed: Signed): string {
    const encoded = signed.key.split("/").map(encodeURIComponent).join("/");
    const query = new URLSearchParams({
      exp: String(signed.exp),
      ct: signed.contentType,
      size: String(signed.size),
      sig: sign(config.secret, signed),
    });
    return `${baseUrl}${LOCAL_ROUTE}/${encoded}?${query}`;
  }

  const expiry = (expiresIn: number) =>
    Math.floor(Date.now() / 1000) + Math.floor(expiresIn);

  return {
    async put(key, body, contentType) {
      const file = fileOf(dataRoot, key);
      const meta = fileOf(metaRoot, key);
      await mkdir(path.dirname(file), { recursive: true });
      await mkdir(path.dirname(meta), { recursive: true });
      await writeFile(file, body);
      await writeFile(meta, contentType);
    },

    async get(key) {
      const bytes = await readFile(fileOf(dataRoot, key)).catch(() => null);
      return bytes ? new Uint8Array(bytes) : null;
    },

    async head(key) {
      const file = fileOf(dataRoot, key);
      if (!(await exists(file))) return null;
      const [info, type] = await Promise.all([
        stat(file),
        readFile(fileOf(metaRoot, key), "utf8").catch(
          () => "application/octet-stream",
        ),
      ]);
      return { size: info.size, contentType: type };
    },

    async delete(keys) {
      for (const key of keys) await remove(key);
    },

    async deletePrefix(prefix) {
      assertValidKey(prefix);
      const keys = (await walk(dataRoot)).filter((key) =>
        key.startsWith(prefix),
      );
      for (const key of keys) await remove(key);
      return keys.length;
    },

    async presignPut(key, { contentType, size, expiresIn }) {
      assertValidKey(key);
      return url({
        method: "PUT",
        key,
        exp: expiry(expiresIn),
        contentType,
        size,
      });
    },

    async presignGet(key, { expiresIn, contentType }) {
      assertValidKey(key);
      return url({
        method: "GET",
        key,
        exp: expiry(expiresIn),
        contentType,
        size: 0,
      });
    },

    origin() {
      return null;
    },
  };
}
