import { createHash } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { assertValidKey } from "infra/storage/keys";
import type { Storage } from "infra/storage";

export type R2Config = {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

const DELETE_BATCH = 1000;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * Driver do Cloudflare R2 (API S3). Erros dizem só a operação e o status:
 * nunca a chave, a URL assinada nem as credenciais.
 */
export function createR2Storage(config: R2Config): Storage {
  const endpoint = config.endpoint.replace(/\/+$/, "");
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
  });

  function objectUrl(key: string): URL {
    assertValidKey(key);
    const path = key.split("/").map(encodeURIComponent).join("/");
    return new URL(`${endpoint}/${config.bucket}/${path}`);
  }

  function bucketUrl(): URL {
    return new URL(`${endpoint}/${config.bucket}`);
  }

  async function send(
    url: URL,
    init: { method: string; body?: BodyInit; headers?: HeadersInit },
  ): Promise<Response> {
    const request = await client.sign(url.toString(), init);
    return fetch(request);
  }

  async function presign(
    url: URL,
    method: string,
    expiresIn: number,
    headers?: Record<string, string>,
  ): Promise<string> {
    url.searchParams.set("X-Amz-Expires", String(expiresIn));
    const signed = await client.sign(url.toString(), {
      method,
      headers,
      aws: { signQuery: true, allHeaders: true },
    });
    // URLSearchParams escreve o espaço como "+"; o R2 aceita os dois, mas %20
    // não deixa dúvida (um "+" de verdade já vem como %2B).
    return signed.url.replace(/\+/g, "%20");
  }

  async function deleteBatch(keys: string[]): Promise<void> {
    const body =
      '<?xml version="1.0" encoding="UTF-8"?><Delete><Quiet>true</Quiet>' +
      keys
        .map((key) => `<Object><Key>${escapeXml(key)}</Key></Object>`)
        .join("") +
      "</Delete>";
    const url = bucketUrl();
    url.searchParams.set("delete", "");
    const response = await send(url, {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/xml",
        "Content-MD5": createHash("md5").update(body).digest("base64"),
      },
    });
    const text = await response.text();
    if (!response.ok || text.includes("<Error>")) {
      throw new Error(`Falha ao apagar no R2 (status ${response.status}).`);
    }
  }

  async function deleteKeys(keys: string[]): Promise<void> {
    keys.forEach(assertValidKey);
    for (let i = 0; i < keys.length; i += DELETE_BATCH) {
      await deleteBatch(keys.slice(i, i + DELETE_BATCH));
    }
  }

  return {
    async put(key, body, contentType) {
      const response = await send(objectUrl(key), {
        method: "PUT",
        body: body as BodyInit,
        headers: { "Content-Type": contentType },
      });
      if (!response.ok) {
        throw new Error(`Falha ao gravar no R2 (status ${response.status}).`);
      }
    },

    async get(key) {
      const response = await send(objectUrl(key), { method: "GET" });
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`Falha ao ler do R2 (status ${response.status}).`);
      }
      return new Uint8Array(await response.arrayBuffer());
    },

    async head(key) {
      const response = await send(objectUrl(key), { method: "HEAD" });
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`Falha ao consultar o R2 (status ${response.status}).`);
      }
      return {
        size: Number(response.headers.get("content-length") ?? 0),
        contentType:
          response.headers.get("content-type") ?? "application/octet-stream",
      };
    },

    delete: deleteKeys,

    async deletePrefix(prefix) {
      assertValidKey(prefix);
      let total = 0;
      let token: string | null = null;
      do {
        const url = bucketUrl();
        url.searchParams.set("list-type", "2");
        url.searchParams.set("prefix", prefix);
        if (token) url.searchParams.set("continuation-token", token);
        const response = await send(url, { method: "GET" });
        if (!response.ok) {
          throw new Error(`Falha ao listar o R2 (status ${response.status}).`);
        }
        const xml = await response.text();
        const keys = [...xml.matchAll(/<Key>([\s\S]*?)<\/Key>/g)].map((m) =>
          unescapeXml(m[1]),
        );
        if (keys.length > 0) {
          await deleteKeys(keys);
          total += keys.length;
        }
        const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
        const next = xml.match(
          /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/,
        );
        token = truncated && next ? unescapeXml(next[1]) : null;
      } while (token);
      return total;
    },

    presignPut(key, { contentType, size, expiresIn }) {
      return presign(objectUrl(key), "PUT", expiresIn, {
        "Content-Type": contentType,
        "Content-Length": String(size),
      });
    },

    presignGet(key, { expiresIn, contentType }) {
      const url = objectUrl(key);
      url.searchParams.set("response-cache-control", "private, no-store");
      url.searchParams.set("response-content-type", contentType);
      return presign(url, "GET", expiresIn);
    },

    origin() {
      return new URL(endpoint).origin;
    },
  };
}
