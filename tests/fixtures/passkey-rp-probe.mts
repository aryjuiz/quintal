// Roda fora do Jest (o Better Auth é só ESM): monta o Better Auth com as
// opções de passkey do Quintal e pede as opções de entrada como uma visita a
// `visit`. Imprime o status e o rpId que o navegador receberia.
//   tsx tests/fixtures/passkey-rp-probe.mts <baseURL ou ""> <visit>
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { passkeyOptions } from "../../lib/passkey";

const [baseURL, visit] = process.argv.slice(2);
// Como no preview da Vercel: sem a variável, o Better Auth usa a visita.
delete process.env.BETTER_AUTH_URL;

const auth = betterAuth({
  database: memoryAdapter({
    user: [],
    session: [],
    account: [],
    verification: [],
    passkeys: [],
  }),
  secret: "segredo-so-do-teste-com-32-caracteres",
  baseURL: baseURL || undefined,
  logger: { disabled: true },
  plugins: [passkey(passkeyOptions)],
});

const response = await auth.handler(
  new Request(`${visit}/api/auth/passkey/generate-authenticate-options`, {
    headers: { origin: visit },
  }),
);
const body = response.ok ? await response.json() : null;
console.log(JSON.stringify({ status: response.status, rpId: body?.rpId }));
