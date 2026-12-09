import database from "infra/database";
import {
  SoftwareAuthenticator,
  type AuthenticationOptions,
  type RegistrationOptions,
} from "tests/fixtures/webauthn";
import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";
const AUTH = `${ORIGIN}/api/auth`;

// Começa num ponto aleatório, como o orchestrator, para não repetir IP entre
// arquivos dentro do minuto do limite.
let ip = Math.floor(Math.random() * 60000);
const nextIp = () => {
  ip += 1;
  return `10.251.${Math.floor(ip / 250) % 250}.${(ip % 250) + 1}`;
};

type Call = {
  method?: "GET" | "POST";
  cookies?: string[];
  body?: unknown;
  ip?: string;
};

/** Um pedido como o navegador faria: com Origin e os cookies juntos. */
async function call(path: string, { method, cookies = [], body, ip }: Call) {
  const response = await fetch(`${AUTH}${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: {
      origin: ORIGIN,
      "x-forwarded-for": ip ?? nextIp(),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(cookies.length ? { cookie: cookies.join("; ") } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookies = response.headers
    .getSetCookie()
    .map((header) => header.split(";")[0]);
  return { response, setCookies };
}

const countUsers = async () =>
  (await database.query("SELECT count(*)::int AS total FROM users")).rows[0]
    .total;

/** Cria uma passkey para quem tem a sessão `cookie`, como a página /conta. */
async function registerPasskey(
  cookie: string,
  authenticator: SoftwareAuthenticator,
  name?: string,
) {
  const options = await call("/passkey/generate-register-options", {
    cookies: [cookie],
  });
  expect(options.response.status).toBe(200);
  const json = (await options.response.json()) as RegistrationOptions;
  return call("/passkey/verify-registration", {
    cookies: [cookie, ...options.setCookies],
    body: { response: authenticator.register(json), name },
  });
}

/** Entra com a passkey, sem sessão, como o botão de /entrar. */
async function signInWithPasskey(
  authenticator: SoftwareAuthenticator,
  overrides: { origin?: string; counter?: number } = {},
) {
  const options = await call("/passkey/generate-authenticate-options", {});
  expect(options.response.status).toBe(200);
  const json = (await options.response.json()) as AuthenticationOptions;
  return call("/passkey/verify-authentication", {
    cookies: options.setCookies,
    body: { response: authenticator.authenticate(json, overrides) },
  });
}

async function listPasskeys(cookie: string) {
  const { response } = await call("/passkey/list-user-passkeys", {
    cookies: [cookie],
  });
  expect(response.status).toBe(200);
  return (await response.json()) as { id: string; name: string }[];
}

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

beforeEach(async () => {
  await database.query("TRUNCATE users CASCADE");
});

const fakeOptions: RegistrationOptions = {
  challenge: "AAAA",
  rp: { id: "localhost" },
};

describe("without a session", () => {
  test("registering and listing answer 401", async () => {
    for (const path of [
      "/passkey/generate-register-options",
      "/passkey/list-user-passkeys",
    ]) {
      const { response } = await call(path, {});
      expect(response.status).toBe(401);
    }
    const verify = await call("/passkey/verify-registration", {
      body: { response: new SoftwareAuthenticator().register(fakeOptions) },
    });
    expect(verify.response.status).toBe(401);
    const remove = await call("/passkey/delete-passkey", {
      body: { id: "qualquer" },
    });
    expect(remove.response.status).toBe(401);
  });
});

test("offers the email as the account and Quintal as the site", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  // O nome pedido na URL não troca a conta que o aparelho mostra.
  const { response } = await call(
    "/passkey/generate-register-options?name=Outra",
    { cookies: [cookie] },
  );
  expect(response.status).toBe(200);
  const options = await response.json();
  expect(options.rp).toEqual({ name: "Quintal", id: "localhost" });
  expect(options.user.name).toBe("ana@quintal.local");
  expect(options.user.displayName).toBe("ana@quintal.local");
});

test("creates a passkey and then signs in with it, without the email", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const phone = new SoftwareAuthenticator();

  const created = await registerPasskey(cookie, phone, "  iPhone  ");
  expect(created.response.status).toBe(200);
  const stored = await database.query(
    "SELECT user_id, name, credential_id, counter FROM passkeys",
  );
  expect(stored.rows).toEqual([
    {
      user_id: ana.id,
      name: "iPhone",
      credential_id: phone.id,
      counter: "0",
    },
  ]);

  const usersBefore = await countUsers();
  const signedIn = await signInWithPasskey(phone);
  expect(signedIn.response.status).toBe(200);
  const session = signedIn.setCookies.find((pair) =>
    pair.startsWith("quintal.session_token="),
  );
  expect(session).toBeDefined();
  const me = await call("/get-session", { cookies: [session!] });
  expect((await me.response.json()).user.email).toBe("ana@quintal.local");
  expect(await countUsers()).toBe(usersBefore);
});

test("a repeated counter (a cloned key) is refused", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const phone = new SoftwareAuthenticator();
  await registerPasskey(cookie, phone);
  expect((await signInWithPasskey(phone, { counter: 5 })).response.status).toBe(
    200,
  );
  const replay = await signInWithPasskey(phone, { counter: 5 });
  expect(replay.response.status).toBe(400);
  expect(replay.setCookies.join()).not.toContain("quintal.session_token=");
});

test("an answer made for another site is refused", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const phone = new SoftwareAuthenticator();
  await registerPasskey(cookie, phone);
  const phished = await signInWithPasskey(phone, {
    origin: "https://quintal.example",
  });
  expect(phished.response.status).toBe(400);
  expect(phished.setCookies.join()).not.toContain("quintal.session_token=");
});

test("the list never shows someone else's passkeys, nor deletes them", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.createUser({ email: "bia@quintal.local" });
  const ana = await orchestrator.signInAs("ana@quintal.local");
  const bia = await orchestrator.signInAs("bia@quintal.local");
  await registerPasskey(ana.cookie, new SoftwareAuthenticator(), "Mac");

  const anaList = await listPasskeys(ana.cookie);
  expect(anaList.map((passkey) => passkey.name)).toEqual(["Mac"]);
  expect(await listPasskeys(bia.cookie)).toEqual([]);

  const stolen = await call("/passkey/delete-passkey", {
    cookies: [bia.cookie],
    body: { id: anaList[0].id },
  });
  expect(stolen.response.status).toBe(401);
  expect(await listPasskeys(ana.cookie)).toHaveLength(1);

  const own = await call("/passkey/delete-passkey", {
    cookies: [ana.cookie],
    body: { id: anaList[0].id },
  });
  expect(own.response.status).toBe(200);
  expect(await listPasskeys(ana.cookie)).toEqual([]);
});

test("no passkey path creates a user", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const before = await countUsers();

  // Uma chave que o Quintal nunca viu.
  const stranger = await signInWithPasskey(new SoftwareAuthenticator());
  expect(stranger.response.status).toBe(401);
  // Cadastrar sem sessão, pedindo para abrir uma.
  const register = await call("/passkey/verify-registration", {
    body: {
      response: new SoftwareAuthenticator().register(fakeOptions),
      createSession: true,
    },
  });
  expect(register.response.status).toBe(401);

  expect(await countUsers()).toBe(before);
  const passkeys = await database.query("SELECT 1 FROM passkeys");
  expect(passkeys.rowCount).toBe(0);
});

test("names are trimmed, capped at 60 and default to Passkey", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");

  const long = await registerPasskey(
    cookie,
    new SoftwareAuthenticator(),
    "x".repeat(61),
  );
  expect(long.response.status).toBe(400);
  expect(await listPasskeys(cookie)).toEqual([]);

  const blank = await registerPasskey(cookie, new SoftwareAuthenticator(), " ");
  expect(blank.response.status).toBe(200);
  const named = await listPasskeys(cookie);
  expect(named.map((passkey) => passkey.name)).toEqual(["Passkey"]);
});

test("creating a passkey asks for a recent sign-in", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  await database.query(
    "UPDATE sessions SET created_at = now() - interval '2 days' WHERE user_id = $1",
    [ana.id],
  );
  const { response } = await call("/passkey/generate-register-options", {
    cookies: [cookie],
  });
  expect(response.status).toBe(403);
  expect((await response.json()).code).toBe("SESSION_NOT_FRESH");
});

test("renaming is closed: the name is chosen when the passkey is created", async () => {
  await orchestrator.createUser({ email: "ana@quintal.local" });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  await registerPasskey(cookie, new SoftwareAuthenticator(), "Mac");
  const [passkey] = await listPasskeys(cookie);
  const { response } = await call("/passkey/update-passkey", {
    cookies: [cookie],
    body: { id: passkey.id, name: "Outro" },
  });
  expect(response.status).toBe(404);
  expect((await listPasskeys(cookie))[0].name).toBe("Mac");
});

test("the passkey routes are rate limited per address", async () => {
  const address = nextIp();
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 11; attempt += 1) {
    const { response } = await call("/passkey/generate-authenticate-options", {
      ip: address,
    });
    statuses.push(response.status);
  }
  expect(statuses.slice(0, 10).every((status) => status === 200)).toBe(true);
  expect(statuses[10]).toBe(429);
});
