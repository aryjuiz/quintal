import retry from "async-retry";
import { randomBytes, randomUUID } from "node:crypto";
import database, { getDatabaseConfig } from "infra/database";
import { runPendingMigrations } from "infra/migrator";
import { normalizeEmail } from "models/access";
import { grantConsents, REQUIRED_CONSENTS } from "models/consent";
import type { Viewer } from "models/session";

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/**
 * Só para testes: apaga tudo do banco local. Recusa qualquer outro host, para
 * um DATABASE_URL de produção exportado no shell nunca chegar ao DROP.
 */
async function clearDatabase(): Promise<void> {
  const { hostname } = new URL(getDatabaseConfig().connectionString);
  if (!LOCAL_HOSTS.includes(hostname)) {
    throw new Error("clearDatabase só apaga um banco local (localhost).");
  }
  await database.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
}

/** Espera o `next dev` responder 200 em /api/v1/status. */
async function waitForAllServices(): Promise<void> {
  await retry(
    async () => {
      const response = await fetch("http://localhost:3000/api/v1/status");
      if (response.status !== 200) throw new Error(`status ${response.status}`);
    },
    { retries: 100, maxTimeout: 1000 },
  );
  await retry(
    async () => {
      const response = await fetch(`${MAILPIT}/messages`);
      if (response.status !== 200) throw new Error(`status ${response.status}`);
    },
    { retries: 100, maxTimeout: 1000 },
  );
}

const MAILPIT = "http://localhost:8025/api/v1";

type Email = { to: string[]; subject: string; text: string };

/** Só para testes: esvazia a caixa do Mailpit. */
async function deleteAllEmails(): Promise<void> {
  const response = await fetch(`${MAILPIT}/messages`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Mailpit ${response.status}`);
}

/** Só para testes: o e-mail mais recente do Mailpit, ou null. */
async function getLastEmail(): Promise<Email | null> {
  const list = await fetch(`${MAILPIT}/messages`).then((r) => r.json());
  const last = list.messages?.[0];
  if (!last) return null;
  const message = await fetch(`${MAILPIT}/message/${last.ID}`).then((r) =>
    r.json(),
  );
  return {
    to: message.To.map((person: { Address: string }) => person.Address),
    subject: message.Subject,
    text: message.Text,
  };
}

/**
 * Só para testes: espera o e-mail mais recente para `to`. O link mágico sai
 * depois da resposta (after), então ele pode chegar um instante depois.
 */
async function waitForEmail(to: string): Promise<Email> {
  return retry(
    async () => {
      const email = await getLastEmail();
      if (!email?.to.includes(to)) throw new Error("O e-mail não chegou.");
      return email;
    },
    { retries: 50, minTimeout: 50, maxTimeout: 200 },
  );
}

/** Só para testes: o primeiro link do texto de um e-mail. */
function extractMagicLink(text: string): string {
  const link = text.match(/https?:\/\/\S+/)?.[0];
  if (!link) throw new Error("Nenhum link no e-mail.");
  return link;
}

/** Só para testes: cria uma pessoa direto no banco, sem passar pelo link. */
async function createUser(input: {
  email: string;
  name?: string;
  username?: string;
}): Promise<Viewer> {
  const result = await database.query({
    text: `INSERT INTO users (id, email, name, role, username)
           VALUES ($1, $2, $3, 'member', $4)
           RETURNING id, email, name, role`,
    values: [
      randomUUID(),
      normalizeEmail(input.email),
      input.name ?? "Pessoa de teste",
      // Sem @ pedido, um único e válido: o portão do @ não atrapalha os testes.
      input.username ?? `u_${randomBytes(6).toString("hex")}`,
    ],
  });
  return result.rows[0] as Viewer;
}

const ORIGIN = "http://localhost:3000";
const AUTH = `${ORIGIN}/api/auth`;
// Começa num ponto aleatório para arquivos de teste diferentes não repetirem
// o mesmo IP dentro de um minuto.
let fakeIp = Math.floor(Math.random() * 60000);

/** Um IP diferente por chamada, para o limite de tentativas não atrapalhar. */
function nextFakeIp(): string {
  fakeIp += 1;
  return `10.250.${Math.floor(fakeIp / 250) % 250}.${(fakeIp % 250) + 1}`;
}

/**
 * Só para testes: entra pelo link mágico de verdade (pede, lê no Mailpit e
 * abre) e devolve o par `quintal.session_token=...` para o cabeçalho cookie.
 */
async function signInAs(
  email: string,
): Promise<{ cookie: string; userId: string }> {
  await deleteAllEmails();
  const ip = nextFakeIp();
  const asked = await fetch(`${AUTH}/sign-in/magic-link`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
      origin: ORIGIN, // como um navegador; sem ele o Better Auth recusa
    },
    body: JSON.stringify({ email, callbackURL: "/diario" }),
  });
  if (asked.status !== 200) throw new Error(`sign-in ${asked.status}`);
  const message = await waitForEmail(normalizeEmail(email));
  const verify = await fetch(extractMagicLink(message.text), {
    redirect: "manual",
    headers: { "x-forwarded-for": ip },
  });
  const cookie = verify.headers
    .getSetCookie()
    .map((header) => header.split(";")[0])
    .find((pair) => pair.startsWith("quintal.session_token="));
  if (!cookie) throw new Error(`Sem cookie de sessão (${verify.status}).`);
  const user = await database.query({
    text: "SELECT id FROM users WHERE email = $1",
    values: [normalizeEmail(email)],
  });
  return { cookie, userId: user.rows[0].id };
}

/**
 * Só para testes: grava uma passkey direto no banco, sem a cerimônia (que tem
 * teste próprio em tests/integration/api/auth/passkey.test.ts).
 */
async function createPasskey(
  userId: string,
  input: { name: string; createdAt?: Date },
): Promise<{ id: string; publicKey: string }> {
  const id = randomUUID();
  const publicKey = `chave-publica-${id}`;
  await database.query({
    text: `INSERT INTO passkeys (id, user_id, name, public_key, credential_id,
             counter, device_type, backed_up, created_at)
           VALUES ($1, $2, $3, $4, $5, 0, 'multiDevice', true, $6)`,
    values: [
      id,
      userId,
      input.name,
      publicKey,
      `credencial-${id}`,
      input.createdAt ?? new Date(),
    ],
  });
  return { id, publicKey };
}

/** Só para testes: aceita todos os consentimentos da versão atual. */
async function grantAllConsents(userId: string): Promise<void> {
  await grantConsents(userId, [...REQUIRED_CONSENTS]);
}

/** Só para testes: dá um @ válido e único a quem entrou sem escolher. */
async function giveUsername(userId: string): Promise<void> {
  await database.query({
    text: "UPDATE users SET username = $2 WHERE id = $1",
    values: [userId, `u_${randomBytes(6).toString("hex")}`],
  });
}

/** Só para testes: `member` entra no círculo de `owner`, sem as regras do modelo. */
async function addToCircle(owner: Viewer, member: Viewer): Promise<void> {
  await database.query({
    text: `INSERT INTO circles (owner_id) VALUES ($1)
           ON CONFLICT (owner_id) DO NOTHING`,
    values: [owner.id],
  });
  await database.query({
    text: `INSERT INTO circle_members (circle_id, user_id)
           SELECT id, $2 FROM circles WHERE owner_id = $1
           ON CONFLICT DO NOTHING`,
    values: [owner.id, member.id],
  });
}

const orchestrator = {
  waitForAllServices,
  deleteAllEmails,
  getLastEmail,
  waitForEmail,
  clearDatabase,
  runPendingMigrations,
  extractMagicLink,
  createUser,
  signInAs,
  grantAllConsents,
  giveUsername,
  createPasskey,
  addToCircle,
};

export default orchestrator;
