import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";

/**
 * Um Have I Been Pwned de mentira, para o `next dev` do `npm test` (que recebe
 * `PWNED_PASSWORDS_URL` apontando para cá). Responde à rota `/range/<prefixo>`
 * como o serviço de verdade: sufixos do SHA-1 com contagem, um por linha.
 */
export const PWNED_PORT = 3901;

const sha1 = (text: string) =>
  createHash("sha1").update(text).digest("hex").toUpperCase();

export type PwnedServer = {
  /** Senhas que o serviço diz que vazaram. */
  leak(password: string): void;
  /** Fora do ar: responde 503 até `up()`. */
  down(): void;
  up(): void;
  /** Prefixos pedidos, para conferir que a senha não saiu daqui. */
  requests: string[];
  close(): Promise<void>;
};

export async function startPwnedServer(): Promise<PwnedServer> {
  const leaked = new Set<string>();
  const requests: string[] = [];
  let available = true;

  const server: Server = createServer((request, response) => {
    const prefix = request.url?.match(/^\/range\/([0-9A-F]{5})$/i)?.[1];
    requests.push(request.url ?? "");
    if (!available || !prefix) {
      response.writeHead(available ? 404 : 503).end();
      return;
    }
    const lines = [...leaked]
      .filter((hash) => hash.startsWith(prefix.toUpperCase()))
      .map((hash) => `${hash.slice(5)}:7`);
    // O enchimento do Add-Padding: linhas com contagem 0.
    lines.push("0123456789ABCDEF0123456789ABCDEF012:0");
    response.writeHead(200, { "content-type": "text/plain" });
    response.end(lines.join("\r\n"));
  });

  await new Promise<void>((resolve) =>
    server.listen(PWNED_PORT, "127.0.0.1", resolve),
  );

  return {
    leak: (password) => leaked.add(sha1(password)),
    down: () => {
      available = false;
    },
    up: () => {
      available = true;
    },
    requests,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
