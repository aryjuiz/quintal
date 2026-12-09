import database from "infra/database";

export const ORIGIN = "http://localhost:3000";

// Começa num ponto aleatório, como o orchestrator, para não repetir IP entre
// arquivos dentro do minuto do limite.
let ip = Math.floor(Math.random() * 60000);
export const nextIp = () => {
  ip += 1;
  return `10.252.${Math.floor(ip / 250) % 250}.${(ip % 250) + 1}`;
};

type Call = {
  method?: "GET" | "POST";
  cookies?: string[];
  body?: unknown;
  ip?: string;
};

/**
 * Um pedido como o navegador faria: com Origin, um IP e os cookies juntos.
 * `path` começa em `/api/...`.
 */
export async function call(
  path: string,
  { method, cookies = [], body, ip }: Call = {},
) {
  const response = await fetch(`${ORIGIN}${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    redirect: "manual",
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
  const sessionCookie = setCookies.find(
    (pair) =>
      pair.startsWith("quintal.session_token=") &&
      pair !== "quintal.session_token=",
  );
  return { response, setCookies, sessionCookie };
}

/** Cria a senha de quem tem a sessão `cookie`, como a página /conta. */
export const createPassword = (cookie: string, newPassword: string) =>
  call("/api/v1/me/password", { cookies: [cookie], body: { newPassword } });

/** Entra com e-mail e senha, como /entrar. */
export const signInWithPassword = (
  email: string,
  password: string,
  ip?: string,
) => call("/api/auth/sign-in/email", { body: { email, password }, ip });

/** O hash guardado para a pessoa, ou null. */
export async function storedPassword(userId: string): Promise<string | null> {
  const result = await database.query<{ password: string | null }>(
    `SELECT password FROM accounts
      WHERE user_id = $1 AND provider_id = 'credential'`,
    [userId],
  );
  return result.rows[0]?.password ?? null;
}

/** A sessão ainda vale? */
export async function sessionIsValid(cookie: string): Promise<boolean> {
  const { response } = await call("/api/auth/get-session", {
    cookies: [cookie],
  });
  const body = (await response.json()) as { user?: unknown } | null;
  return Boolean(body?.user);
}

/** Senhas de teste: 10 ou mais caracteres e fora da lista de vazadas. */
export const GOOD = "caderno com margem 42";
export const OTHER = "quintal de laranjeiras";
