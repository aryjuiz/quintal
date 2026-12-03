# M1 Meu diário — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar a fundação da M0 no seu diário de uso diário: entrar por link mágico, aceitar os consentimentos, escrever pensamentos e ideias com data retroativa e música, ver a linha do tempo, voltar a qualquer dia pelo calendário, ter um perfil com nome, título do diário e bio, buscar em português, exportar tudo e excluir a conta, com a segurança e a LGPD que o design exige desde a M1.

**Architecture:** Regras de negócio em `models/`, sempre recebendo o `viewer`; quem vê o quê fica só em `models/authorization/`. Páginas em `app/` (grupos `(publico)`, `(onboarding)` e `(app)`) chamam os models por Server Actions finas; rotas `app/api/v1/**` só onde precisa de HTTP (autenticação, música, exportação, cron). Better Auth cuida do link mágico usando o mesmo `Pool` do `pg`, com tabelas em `snake_case` criadas pelas nossas migrações. E-mail vai pelo Mailpit em desenvolvimento e pelo Resend em produção.

**Tech Stack:** a da M0 + `better-auth`, `resend`, `nodemailer`, `@date-fns/tz`, `fflate`; Mailpit (Docker) para e-mail local; GitHub Actions + `age` + Cloudflare R2 para backup.

**Spec:** `docs/superpowers/specs/2026-12-03-quintal-design.md` (Modelo de dados, Autorização, LGPD e segurança, Experiência aconchegante, linha M1 dos Milestones). Telas de referência: `design/mockups/index.html` (telas 1, 2 e 3). Base: `docs/superpowers/plans/2026-12-03-m0-fundacao.md` concluída.

## Pré-requisitos (você)

- Resend: conta criada com o mesmo e-mail que será o `ADMIN_EMAIL`. Sem domínio próprio (que chega na M3), o Resend só entrega para o dono da conta, e na M1 só você entra.
- Variáveis na Vercel (Production e Preview), coladas por você: `ADMIN_EMAIL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL` (URL de produção), `EMAIL_FROM` (`Quintal <onboarding@resend.dev>` até a M3), `RESEND_API_KEY`, `CRON_SECRET` (`openssl rand -hex 32`) e `PRIVACY_CONTACT_EMAIL`.
- Para a Task 13: conta na Cloudflare (R2) e o `age` instalado (`brew install age`).

## Global Constraints

- Login só por link mágico: vale 15 minutos (`expiresIn: 900`) e funciona uma vez. Assunto do e-mail: "Seu link para entrar no Quintal". Passkeys só na M3.
- Cadastro fechado: na M1 só o `ADMIN_EMAIL` cria conta. Um e-mail desconhecido recebe a mesma resposta e nenhum e-mail.
- Limites: `/sign-in/magic-link` aceita 3 pedidos por minuto por IP; a busca de música, 30 por minuto por pessoa.
- Sessão de 30 dias, renovada a cada 24 h, com cookies de prefixo `quintal`.
- Consentimentos obrigatórios e separados, versão `2026-12`: `age_18`, `terms` e `sensitive_data`.
- Todo momento nasce "Só eu". Na M1 só o autor lê, por um único predicado; sem acesso, a resposta é 404 e nenhum metadado.
- Texto do momento entre 1 e 10.000 caracteres. A data não pode passar de agora + 5 minutos nem ser anterior a 1900.
- Fuso padrão `America/Sao_Paulo`, datas em pt-BR e relógio de 24 h.
- Termos de busca nunca vão para a URL: a busca usa Server Action (POST).
- Música: iTunes Search (`country=BR`, `entity=song`, `limit=8`) com o Deezer de reserva. Só se guarda o snapshot; prévias de áudio, nunca. As capas passam pelo `next/image`.
- Exportação em ZIP com Markdown e JSON, servida com `Cache-Control: private, no-store`.
- Exclusão de conta com carência de 7 dias. Momentos excluídos somem de vez depois de 30 dias.
- Logs nunca levam corpo de momento, e-mail, token, termo de busca, cookie ou URL com query.
- Cabeçalhos: CSP com nonce, `Referrer-Policy: no-referrer` e nada de geolocalização, câmera ou microfone.
- Backups diários, criptografados com `age`, no R2, com retenção de 14 dias.
- Branch `m1-meu-diario`, um commit por task e PR para `main`. O merge é seu.

## Review Focus

1. Virada do dia no fuso: um momento às 23:30 de São Paulo (02:30 UTC do dia seguinte) fica no dia certo, no grupo e no calendário (Task 5 e Task 6).
2. HTML ou Markdown hostil no texto (`<script>`, `<img onerror>`, uma linha `---`): aparece escapado na tela e literal na exportação, sem quebrar o front matter (Task 7 e Task 10).
3. Link mágico expirado ou usado duas vezes: vai para `/entrar?erro=link-invalido` com mensagem amigável, nunca para uma página de erro (Task 3).
4. Busca com aspas, `&`, `:*`, `!!!`, emoji ou só espaços: nunca dá 500; busca vazia devolve lista vazia (Task 8).
5. Conta excluída tentando voltar: a sessão antiga para de valer e um e-mail que não é o `ADMIN_EMAIL` não recebe mais link (Task 11).

---

## Estrutura de arquivos

| Arquivo                                                                          | Responsabilidade                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `infra/errors.ts`, `infra/logger.ts`, `infra/controller.ts`                      | erros com mensagem em pt-BR, logs sem conteúdo, respostas JSON das rotas |
| `infra/email.ts`                                                                 | envio de e-mail (Mailpit ou Resend)                                      |
| `lib/auth.ts`, `lib/auth-client.ts`, `app/api/auth/[...all]/route.ts`            | Better Auth com link mágico                                              |
| `models/access.ts`                                                               | quem pode receber link (cresce na M3 com convites)                       |
| `models/rate-limit.ts`                                                           | limites guardados no Postgres                                            |
| `models/session.ts`, `models/consent.ts`, `models/profile.ts`, `models/audit.ts` | quem é o leitor, consentimentos, nome e trilha de eventos                |
| `lib/dates.ts`, `lib/calendar.ts`, `lib/shortcuts.ts`                            | funções puras de data, calendário do mês e atalhos do composer           |
| `models/authorization/moments.ts`                                                | o predicado de visibilidade                                              |
| `models/moment.ts`, `models/moment-form.ts`                                      | momentos e leitura do formulário                                         |
| `models/search.ts`                                                               | busca em português                                                       |
| `infra/music/itunes.ts`, `infra/music/deezer.ts`, `models/music.ts`              | busca de música e validação do snapshot                                  |
| `models/export.ts`, `models/account-deletion.ts`                                 | portabilidade e exclusão                                                 |
| `lib/security-headers.ts`, `proxy.ts`                                            | CSP e cabeçalhos                                                         |
| `app/(publico)/**`, `app/(onboarding)/**`, `app/(app)/**`                        | páginas                                                                  |
| `components/**`                                                                  | componentes de interface (seguindo as telas de exemplo)                  |
| `.github/workflows/backup.yaml`, `docs/runbooks/backup-e-restauracao.md`         | backup                                                                   |
| `docs/lgpd/**`, `docs/adr/0002-meu-diario.md`                                    | LGPD e decisões                                                          |

`tests/orchestrator.ts` ganha, ao longo das tasks: `deleteAllEmails`, `getLastEmail`, `extractMagicLink`, `createUser`, `signInAs` e `grantAllConsents`.

---

### Task 1: Erros, logs sem conteúdo e controlador das rotas

**Files:**

- Create: `infra/errors.ts`, `infra/logger.ts`, `infra/controller.ts`
- Test: `tests/unit/infra/errors.test.ts`, `tests/unit/infra/logger.test.ts`, `tests/unit/infra/controller.test.ts`

**Interfaces:**

- Produces:
  - Classes `ValidationError` (400), `UnauthorizedError` (401), `NotFoundError` (404), `RateLimitError` (429), `InternalServerError` (500) e `ServiceError` (503), todas com `constructor(options?: { message?: string; action?: string; cause?: unknown })`, `statusCode` e `toJSON(): { name: string; message: string; action: string; status_code: number }`.
  - Mensagens padrão (mensagem / ação):

| Classe              | message                             | action                                                    |
| ------------------- | ----------------------------------- | --------------------------------------------------------- |
| ValidationError     | Dados inválidos.                    | Confira os campos e tente de novo.                        |
| UnauthorizedError   | Você precisa entrar para continuar. | Entre com seu e-mail.                                     |
| NotFoundError       | Não encontramos isso.               | Confira o endereço.                                       |
| RateLimitError      | Muitas tentativas em pouco tempo.   | Espere um minuto e tente de novo.                         |
| InternalServerError | Algo deu errado do nosso lado.      | Tente de novo. Se continuar, avise quem cuida do Quintal. |
| ServiceError        | Um serviço externo não respondeu.   | Tente de novo em instantes.                               |

- `REDACTED = "[redigido]"` e `redact(fields: Record<string, unknown>): Record<string, unknown>`: troca, em qualquer profundidade, o valor das chaves que casam com `/body|text|content|email|token|password|secret|cookie|authorization|query|^q$|url/i`.
- `logger.info(event: string, fields?: Record<string, unknown>): void`, `logger.warn(...)` e `logger.error(event: string, error: unknown, fields?: Record<string, unknown>): void`. Cada chamada vira uma linha JSON `{ level, event, time, ...campos }`. Erros das nossas classes saem com `name` e `message`; qualquer outro erro sai só com `name` e `code`.
- `withErrorHandling<C>(handler: (request: Request, context: C) => Promise<Response>): (request: Request, context: C) => Promise<Response>`: erro conhecido vira `Response.json(error.toJSON(), { status })`; desconhecido vira `InternalServerError` e `logger.error("request.failed", error, { method, path })`, com `path` sem query string.

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/unit/infra/logger.test.ts
import { logger, redact, REDACTED } from "infra/logger";

test("redacts sensitive keys at any depth", () => {
  expect(
    redact({
      body: "meu segredo",
      user: { email: "a@b.c" },
      kind: "thought",
      q: "pão",
    }),
  ).toEqual({
    body: REDACTED,
    user: { email: REDACTED },
    kind: "thought",
    q: REDACTED,
  });
});

test("unknown errors are logged without their message", () => {
  const spy = jest.spyOn(console, "error").mockImplementation(() => {});
  const error = Object.assign(
    new Error("Key (email)=(ana@ex.com) already exists"),
    { code: "23505" },
  );
  logger.error("request.failed", error, { path: "/api/v1/x" });
  const line = JSON.parse(spy.mock.calls[0][0]);
  expect(line).toMatchObject({
    level: "error",
    event: "request.failed",
    error: { name: "Error", code: "23505" },
  });
  expect(JSON.stringify(line)).not.toContain("ana@ex.com");
});
```

```ts
// tests/unit/infra/controller.test.ts
import { withErrorHandling } from "infra/controller";
import { NotFoundError } from "infra/errors";

test("known errors become JSON with their status", async () => {
  const handler = withErrorHandling(async () => {
    throw new NotFoundError();
  });
  const response = await handler(
    new Request("http://x/api/v1/a?q=segredo"),
    {},
  );
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    name: "NotFoundError",
    message: "Não encontramos isso.",
    action: "Confira o endereço.",
    status_code: 404,
  });
});

test("unknown errors become a generic 500 and the query string is not logged", async () => {
  const spy = jest.spyOn(console, "error").mockImplementation(() => {});
  const handler = withErrorHandling(async () => {
    throw new Error("boom com dados");
  });
  const response = await handler(
    new Request("http://x/api/v1/a?q=segredo"),
    {},
  );
  expect(response.status).toBe(500);
  expect((await response.json()).message).toBe(
    "Algo deu errado do nosso lado.",
  );
  expect(spy.mock.calls[0][0]).not.toContain("segredo");
  expect(spy.mock.calls[0][0]).not.toContain("boom com dados");
});
```

`tests/unit/infra/errors.test.ts` confere, para cada classe, `statusCode` e o `toJSON()` com as mensagens da tabela, e que `new ValidationError({ message: "X" }).toJSON().message === "X"`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx jest tests/unit/infra/errors.test.ts tests/unit/infra/logger.test.ts tests/unit/infra/controller.test.ts`
Expected: FAIL, com `Cannot find module`.

- [ ] **Step 3: Implementar `infra/errors.ts`, `infra/logger.ts` e `infra/controller.ts`**

Assinaturas, mensagens e regras da seção Interfaces.

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git switch -c m1-meu-diario
git add infra/errors.ts infra/logger.ts infra/controller.ts tests/unit/infra
git commit -m "feat: erros em pt-BR, logs sem conteúdo e controlador das rotas"
```

---

### Task 2: E-mail transacional

**Files:**

- Create: `infra/email.ts`
- Modify: `infra/compose.yaml` (serviço `mailpit`), `.env.development`, `tests/orchestrator.ts`, `package.json` (`resend`, `nodemailer`, `@types/nodemailer`)
- Test: `tests/integration/infra/email.test.ts`

**Interfaces:**

- Consumes: `ServiceError` (Task 1).
- Produces:
  - `type EmailMessage = { to: string; subject: string; text: string }`.
  - `sendEmail(message: EmailMessage): Promise<void>`: com `RESEND_API_KEY` definida, usa o Resend; sem ela, usa SMTP em `SMTP_HOST`:`SMTP_PORT`. Remetente em `EMAIL_FROM`. Qualquer falha vira `ServiceError({ message: "Não foi possível enviar o e-mail agora." })`.
  - `deleteAllEmails(): Promise<void>` (`DELETE http://localhost:8025/api/v1/messages`) e `getLastEmail(): Promise<{ to: string[]; subject: string; text: string } | null>` (a mais recente de `GET /api/v1/messages`, lida em `GET /api/v1/message/{ID}`).

- [ ] **Step 1: Escrever o teste (falha)**

```ts
// tests/integration/infra/email.test.ts
import { sendEmail } from "infra/email";
import orchestrator from "tests/orchestrator";

beforeEach(async () => {
  await orchestrator.deleteAllEmails();
});

test("delivers to Mailpit in development", async () => {
  await sendEmail({
    to: "ana@quintal.local",
    subject: "Olá",
    text: "Corpo do e-mail",
  });
  const email = await orchestrator.getLastEmail();
  expect(email).toEqual({
    to: ["ana@quintal.local"],
    subject: "Olá",
    text: expect.stringContaining("Corpo do e-mail"),
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run services:up && npx jest tests/integration/infra/email.test.ts`
Expected: FAIL (`Cannot find module 'infra/email'`, e o Mailpit ainda não existe).

- [ ] **Step 3: Subir o Mailpit e implementar**

`infra/compose.yaml` ganha:

```yaml
mailpit:
  container_name: quintal-mailpit
  image: axllent/mailpit:latest
  ports:
    - "1025:1025"
    - "8025:8025"
```

`.env.development` ganha:

```dotenv
SMTP_HOST=localhost
SMTP_PORT=1025
EMAIL_FROM="Quintal <ola@quintal.local>"
ADMIN_EMAIL=admin@quintal.local
BETTER_AUTH_SECRET=somente-desenvolvimento-troque-em-producao-000000
BETTER_AUTH_URL=http://localhost:3000
CRON_SECRET=somente-desenvolvimento
PRIVACY_CONTACT_EMAIL=privacidade@quintal.local
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run services:up && npx jest tests/integration/infra/email.test.ts`
Expected: PASS. A mensagem também aparece em `http://localhost:8025`.

- [ ] **Step 5: Commit**

```bash
git add infra/email.ts infra/compose.yaml .env.development tests package.json package-lock.json
git commit -m "feat: e-mail pelo Mailpit em desenvolvimento e pelo Resend em produção"
```

---

### Task 3: Autenticação com link mágico e cadastro fechado

**Files:**

- Create: `infra/migrations/<timestamp>_auth.sql`, `lib/auth.ts`, `lib/auth-client.ts`, `app/api/auth/[...all]/route.ts`, `models/access.ts`, `models/rate-limit.ts`
- Modify: `tests/orchestrator.ts`, `package.json` (`better-auth`)
- Test: `tests/integration/api/auth/magic-link.test.ts`, `tests/unit/models/access.test.ts`

**Interfaces:**

- Consumes: `getPool()` (M0), `sendEmail` (Task 2).
- Produces:
  - `normalizeEmail(email: string): string` (sem espaços nas pontas, minúsculas) e `canReceiveMagicLink(email: string): Promise<boolean>`: verdadeiro se for o `ADMIN_EMAIL` normalizado ou se já existir um usuário com esse e-mail.
  - `authRateLimitStorage: { get(key: string): Promise<{ key: string; count: number; lastRequest: number } | undefined>; set(key: string, value: { key: string; count: number; lastRequest: number }): Promise<void> }`, sobre a tabela `auth_rate_limits`.
  - `auth` (Better Auth) e `authClient` (`createAuthClient` com `magicLinkClient()`). A rota exporta `GET` e `POST` de `toNextJsHandler(auth)`.
  - Orquestrador: `extractMagicLink(text: string): string`, `createUser(input: { email: string; name?: string }): Promise<Viewer>` (insere direto, `role` `member`, `name` padrão "Pessoa de teste") e `signInAs(email: string): Promise<{ cookie: string; userId: string }>` (pede o link com um `x-forwarded-for` único, lê o e-mail, abre o link com `redirect: "manual"` e devolve o cookie de sessão). O tipo `Viewer` é o da Task 4; até lá, declare-o em `models/session.ts` só com o tipo.

- [ ] **Step 1: Escrever a migração**

```sql
-- Up Migration
CREATE TABLE users (
  id text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  email_verified boolean NOT NULL DEFAULT false,
  image text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  invite_quota integer NOT NULL DEFAULT 3 CHECK (invite_quota >= 0),
  invited_by text REFERENCES users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

CREATE TABLE accounts (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  account_id text NOT NULL,
  provider_id text NOT NULL,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE verifications (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX verifications_identifier_idx ON verifications (identifier);

CREATE TABLE auth_rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL,
  last_request bigint NOT NULL
);

-- Down Migration
DROP TABLE auth_rate_limits;
DROP TABLE verifications;
DROP TABLE accounts;
DROP TABLE sessions;
DROP TABLE users;
```

- [ ] **Step 2: Escrever os testes (falham)**

```ts
// tests/integration/api/auth/magic-link.test.ts
import database from "infra/database";
import orchestrator from "tests/orchestrator";

const SIGN_IN = "http://localhost:3000/api/auth/sign-in/magic-link";
const ask = (email: string, ip: string) =>
  fetch(SIGN_IN, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({
      email,
      callbackURL: "/diario",
      errorCallbackURL: "/entrar?erro=link-invalido",
    }),
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

beforeEach(async () => {
  await orchestrator.deleteAllEmails();
});

test("the admin gets a link and becomes admin on first use", async () => {
  expect((await ask("Admin@Quintal.Local ", "10.0.0.1")).status).toBe(200);
  const email = await orchestrator.getLastEmail();
  expect(email?.subject).toBe("Seu link para entrar no Quintal");
  expect(email?.to).toEqual(["admin@quintal.local"]);

  const link = orchestrator.extractMagicLink(email!.text);
  const verify = await fetch(link, { redirect: "manual" });
  expect(verify.status).toBe(302);
  expect(verify.headers.get("location")).toContain("/diario");
  expect(verify.headers.get("set-cookie")).toContain("quintal.session_token=");

  const user = await database.query(
    "SELECT role FROM users WHERE email = 'admin@quintal.local'",
  );
  expect(user.rows).toEqual([{ role: "admin" }]);

  const reused = await fetch(link, { redirect: "manual" });
  expect(reused.headers.get("location")).toContain(
    "/entrar?erro=link-invalido",
  );
});

test("an unknown email gets the same answer and no email", async () => {
  const known = await ask("admin@quintal.local", "10.0.0.2");
  const unknown = await ask("estranho@exemplo.com", "10.0.0.3");
  expect(unknown.status).toBe(known.status);
  expect(await unknown.json()).toEqual(await known.json());
  await orchestrator.deleteAllEmails();
  await ask("outro-estranho@exemplo.com", "10.0.0.4");
  expect(await orchestrator.getLastEmail()).toBeNull();
  const users = await database.query(
    "SELECT count(*)::int AS total FROM users WHERE email LIKE '%estranho%'",
  );
  expect(users.rows[0].total).toBe(0);
});

test("a fourth request in the same minute is rate limited", async () => {
  const statuses = [];
  for (let attempt = 0; attempt < 4; attempt++)
    statuses.push((await ask("admin@quintal.local", "10.9.9.9")).status);
  expect(statuses).toEqual([200, 200, 200, 429]);
});
```

`tests/unit/models/access.test.ts`: `normalizeEmail("  Ana@Ex.COM ") === "ana@ex.com"`.

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- tests/integration/api/auth tests/unit/models/access.test.ts`
Expected: FAIL (a rota `/api/auth/*` não existe).

- [ ] **Step 4: Implementar o Better Auth**

`lib/auth.ts`, com `database: getPool()`, `secret` e `baseURL` do ambiente e estes mapeamentos de nomes (não mude os valores):

```ts
user: {
  modelName: "users",
  fields: { emailVerified: "email_verified", createdAt: "created_at", updatedAt: "updated_at" },
  additionalFields: { role: { type: "string", input: false, defaultValue: "member" } },
},
session: {
  modelName: "sessions",
  expiresIn: 60 * 60 * 24 * 30,
  updateAge: 60 * 60 * 24,
  fields: { userId: "user_id", expiresAt: "expires_at", ipAddress: "ip_address", userAgent: "user_agent", createdAt: "created_at", updatedAt: "updated_at" },
},
account: {
  modelName: "accounts",
  fields: {
    userId: "user_id", accountId: "account_id", providerId: "provider_id", accessToken: "access_token",
    refreshToken: "refresh_token", idToken: "id_token", accessTokenExpiresAt: "access_token_expires_at",
    refreshTokenExpiresAt: "refresh_token_expires_at", createdAt: "created_at", updatedAt: "updated_at",
  },
},
verification: {
  modelName: "verifications",
  fields: { expiresAt: "expires_at", createdAt: "created_at", updatedAt: "updated_at" },
},
rateLimit: { enabled: true, window: 60, max: 100, customRules: { "/sign-in/magic-link": { window: 60, max: 3 } }, customStorage: authRateLimitStorage },
advanced: { cookiePrefix: "quintal" },
```

- Plugins: `magicLink({ expiresIn: 900, sendMagicLink })` e `nextCookies()` (sempre o último). `sendMagicLink({ email, url })` só envia se `canReceiveMagicLink(email)` for verdadeiro; senão retorna sem fazer nada.
- `databaseHooks.user.create.before`: normaliza o e-mail; recusa a criação (`return false`) se `canReceiveMagicLink` for falso, como segunda barreira; marca `role: "admin"` quando o e-mail é o `ADMIN_EMAIL`.
- Texto exato do e-mail:

```text
Olá!

Use este link para entrar no Quintal. Ele vale por 15 minutos e só funciona uma vez:

{url}

Se não foi você que pediu, é só ignorar este e-mail.
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test -- tests/integration/api/auth tests/unit/models/access.test.ts`
Expected: PASS (4 testes).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: entrada por link mágico com cadastro fechado e limite de tentativas"
```

---

### Task 4: Sessão, boas-vindas com consentimentos e páginas legais

**Files:**

- Create: `infra/migrations/<timestamp>_consents_and_audit.sql`, `models/session.ts`, `models/consent.ts`, `models/profile.ts`, `models/audit.ts`, `app/page.tsx` (substitui a da M0), `app/(publico)/entrar/page.tsx`, `components/auth/SignInForm.tsx`, `app/(publico)/privacidade/page.tsx`, `app/(publico)/termos/page.tsx`, `app/(onboarding)/layout.tsx`, `app/(onboarding)/boas-vindas/page.tsx`, `app/(onboarding)/boas-vindas/actions.ts`, `app/(app)/layout.tsx`, `app/(app)/diario/page.tsx` (provisória: título "Meu diário"; a Task 7 completa)
- Modify: `tests/orchestrator.ts` (`grantAllConsents`)
- Test: `tests/integration/models/consent.test.ts`, `tests/integration/pages/gates.test.ts`

**Interfaces:**

- Consumes: `auth` (Task 3), `ValidationError` (Task 1).
- Produces:
  - `type Viewer = { id: string; email: string; name: string; role: "admin" | "member" }`; `getViewer(): Promise<Viewer | null>` (de `auth.api.getSession({ headers: await headers() })`); `requireViewer(): Promise<Viewer>` (sem sessão, `redirect("/entrar")`).
  - `type ConsentKind = "age_18" | "terms" | "sensitive_data"`; `CONSENT_VERSION = "2026-12"`; `REQUIRED_CONSENTS: readonly ConsentKind[]`; `grantConsents(userId: string, kinds: ConsentKind[]): Promise<void>`; `missingConsents(userId: string): Promise<ConsentKind[]>` (na ordem de `REQUIRED_CONSENTS`); `revokeConsent(userId: string, kind: ConsentKind): Promise<void>`.
  - `updateProfile(viewer: Viewer, input: { name: string; diaryTitle?: string; bio?: string }): Promise<void>`: tudo sem espaços nas pontas; nome de 1 a 60 caracteres ("Use de 1 a 60 caracteres no nome."), título do diário até 60 ("Use até 60 caracteres no título.") e bio até 160 ("Use até 160 caracteres na bio."), com `ValidationError`. Colunas novas em `users`: `diary_title text` e `bio text`, na migração desta task.
  - `type AuditAction = "consent.granted" | "consent.revoked" | "export.downloaded" | "deletion.requested" | "deletion.canceled"`; `recordAuditEvent(userId: string, action: AuditAction, metadata?: Record<string, string | number | boolean>): Promise<void>`. Nunca guarda conteúdo.
  - `grantAllConsents(userId: string): Promise<void>` no orquestrador.

Migração:

```sql
-- Up Migration
CREATE TABLE consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('age_18', 'terms', 'sensitive_data')),
  version text NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE UNIQUE INDEX consents_active_idx ON consents (user_id, kind, version) WHERE revoked_at IS NULL;

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  action text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_user_idx ON audit_events (user_id, created_at DESC);

-- Down Migration
DROP TABLE audit_events;
DROP TABLE consents;
```

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/integration/models/consent.test.ts
import { grantConsents, missingConsents, revokeConsent } from "models/consent";
import database from "infra/database";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("a new person owes every consent, separately", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  expect(await missingConsents(ana.id)).toEqual([
    "age_18",
    "terms",
    "sensitive_data",
  ]);
  await grantConsents(ana.id, ["age_18", "terms", "sensitive_data"]);
  expect(await missingConsents(ana.id)).toEqual([]);
  await revokeConsent(ana.id, "sensitive_data");
  expect(await missingConsents(ana.id)).toEqual(["sensitive_data"]);
  const audit = await database.query(
    "SELECT action FROM audit_events WHERE user_id = $1 ORDER BY created_at",
    [ana.id],
  );
  expect(audit.rows.map((row) => row.action)).toEqual([
    "consent.granted",
    "consent.revoked",
  ]);
});
```

```ts
// tests/integration/pages/gates.test.ts
import orchestrator from "tests/orchestrator";

const get = (path: string, cookie?: string) =>
  fetch(`http://localhost:3000${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("the diary asks for sign in, then for consents, then opens", async () => {
  expect((await get("/diario")).headers.get("location")).toContain("/entrar");
  const { cookie, userId } = await orchestrator.signInAs("admin@quintal.local");
  expect((await get("/diario", cookie)).headers.get("location")).toContain(
    "/boas-vindas",
  );
  await orchestrator.grantAllConsents(userId);
  expect((await get("/diario", cookie)).status).toBe(200);
});

test("legal pages are public and name the data protection contact", async () => {
  const privacy = await get("/privacidade");
  expect(privacy.status).toBe(200);
  const html = await privacy.text();
  expect(html).toContain("Encarregado");
  expect(html).toContain("privacidade@quintal.local");
  expect((await get("/termos")).status).toBe(200);
});

test("the sign-in page explains an expired link", async () => {
  expect(await (await get("/entrar?erro=link-invalido")).text()).toContain(
    "Esse link expirou ou já foi usado. Peça um novo.",
  );
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/integration/models/consent.test.ts tests/integration/pages/gates.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar models, páginas e a ação de boas-vindas**

- `app/page.tsx`: com sessão, `redirect("/diario")`; sem sessão, a página "em construção" da M0 com o link "Entrar".
- `/entrar`, textos exatos: título "Entrar no Quintal", rótulo "Seu e-mail", botão "Enviar link de entrada", confirmação "Se esse e-mail tiver acesso, o link chega em instantes. Confira também a caixa de spam." e, com `?erro=link-invalido`, "Esse link expirou ou já foi usado. Peça um novo.". O formulário chama `authClient.signIn.magicLink({ email, callbackURL: "/diario", errorCallbackURL: "/entrar?erro=link-invalido" })`.
- `app/(onboarding)/layout.tsx` exige só a sessão. `/boas-vindas`, textos exatos: título "Antes de começar", campo "Como você quer ser chamado?" e três caixas separadas, nenhuma pré-marcada: "Tenho 18 anos ou mais.", "Li e aceito os Termos de uso." (com link) e "Autorizo o Quintal a guardar o que eu escrever aqui, que pode incluir dados sensíveis sobre mim (como saúde, crenças ou vida íntima), só para mostrar a mim e a quem eu escolher. Posso retirar essa autorização quando quiser." (com link para a política). Botão "Começar meu diário". `acceptConsentsAction(prev, formData)` chama `updateProfile` (só o nome) e `grantConsents` e redireciona para `/diario`; se faltar uma caixa, devolve `{ ok: false, message: "Para usar o Quintal, marque as três caixas." }`.
- `app/(app)/layout.tsx`: `requireViewer()` e, se `missingConsents` não vier vazio, `redirect("/boas-vindas")`.
- `/privacidade` (versão `2026-12`), em linguagem simples, com estas seções: Quem cuida dos seus dados (o encarregado, com o contato de `PRIVACY_CONTACT_EMAIL`); O que guardamos; Para que e com qual base legal (consentimento específico para dados sensíveis, art. 11, I); Com quem os dados ficam (Vercel, Neon, Resend, Cloudflare e GitHub, nos EUA, com os dados do banco em São Paulo); Por quanto tempo (exclusão em 7 dias, backups por 14 dias); Seus direitos (art. 18) e como usá-los (exportar e excluir em `/conta`, ou pelo e-mail do encarregado); Segurança e incidentes; Mudanças nesta política. `/termos`: uso só a partir de 18 anos, tudo privado por padrão, sem anúncios nem venda de dados, exportação e exclusão a qualquer momento, e um projeto pessoal sem garantia de disponibilidade.

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS (4 testes).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: boas-vindas com consentimentos separados e páginas legais"
```

---

### Task 5: Datas em pt-BR e calendário do mês

**Files:**

- Create: `lib/dates.ts`, `lib/calendar.ts`
- Modify: `package.json` (`@date-fns/tz`)
- Test: `tests/unit/lib/dates.test.ts`, `tests/unit/lib/calendar.test.ts`

**Interfaces:**

- Produces:
  - `DEFAULT_TZ = "America/Sao_Paulo"`, `type Precision = "minute" | "day" | "month" | "year"`, `isValidTimeZone(tz: string): boolean`.
  - `dayKey(date: Date, tz: string): string` (`"2026-12-02"`).
  - `zonedInputToDate(local: string, tz: string): Date`: lê `"2026-12-03T07:12"` como hora local daquele fuso.
  - `normalizeOccurredAt(date: Date, precision: Precision, tz: string): Date`: trunca no fuso para o início do minuto, do dia, do mês ou do ano.
  - `groupKey(date: Date, precision: Precision, tz: string): string`: `"2026-12-02"` (minuto ou dia), `"2019-11"` (mês) ou `"2019"` (ano).
  - `formatGroupLabel(key: string, todayKey: string): string` e `formatTime(date: Date, tz: string): string`.
  - `type CalendarCell = { key: string; day: number; label: string; hasMoment: boolean; isToday: boolean; isFuture: boolean }` e `buildMonthCalendar(input: { year: number; month: number; daysWithMoments: ReadonlySet<string>; todayKey: string }): (CalendarCell | null)[]`: `month` de 1 a 12; começa com um `null` para cada dia da semana antes do dia 1 (semana começando no domingo). Serve o painel "Voltar a um dia": é navegação, não meta, então nada marca dia vazio.

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/unit/lib/dates.test.ts
import {
  dayKey,
  formatGroupLabel,
  formatTime,
  groupKey,
  isValidTimeZone,
  normalizeOccurredAt,
  zonedInputToDate,
} from "lib/dates";

const SP = "America/Sao_Paulo";

test("23:30 in São Paulo stays on the local day", () => {
  expect(dayKey(new Date("2026-12-03T02:30:00Z"), SP)).toBe("2026-12-02");
});

test("local input becomes the right instant", () => {
  expect(zonedInputToDate("2026-12-03T07:12", SP).toISOString()).toBe(
    "2026-12-03T10:12:00.000Z",
  );
});

test("precision truncates in the local time zone", () => {
  const date = new Date("2019-11-15T13:45:30Z");
  expect(normalizeOccurredAt(date, "minute", SP).toISOString()).toBe(
    "2019-11-15T13:45:00.000Z",
  );
  expect(normalizeOccurredAt(date, "day", SP).toISOString()).toBe(
    "2019-11-15T03:00:00.000Z",
  );
  expect(normalizeOccurredAt(date, "month", SP).toISOString()).toBe(
    "2019-11-01T03:00:00.000Z",
  );
  expect(normalizeOccurredAt(date, "year", SP).toISOString()).toBe(
    "2019-01-01T03:00:00.000Z",
  );
  expect(groupKey(date, "month", SP)).toBe("2019-11");
  expect(groupKey(date, "year", SP)).toBe("2019");
});

test("group labels read like a diary", () => {
  const today = "2026-12-03";
  expect(formatGroupLabel("2026-12-03", today)).toBe("Hoje");
  expect(formatGroupLabel("2026-12-02", today)).toBe("Ontem");
  expect(formatGroupLabel("2026-11-28", today)).toBe("28 de novembro");
  expect(formatGroupLabel("2025-11-28", today)).toBe("28 de novembro de 2025");
  expect(formatGroupLabel("2026-12-01", today)).toBe("1º de dezembro");
  expect(formatGroupLabel("2019-11", today)).toBe("novembro de 2019");
  expect(formatGroupLabel("2019", today)).toBe("2019");
});

test("time uses a 24-hour clock in the moment's time zone", () => {
  expect(formatTime(new Date("2026-12-03T10:12:00Z"), SP)).toBe("07:12");
  expect(formatTime(new Date("2026-12-03T21:40:00Z"), SP)).toBe("18:40");
});

test("time zones are validated", () => {
  expect(isValidTimeZone(SP)).toBe(true);
  expect(isValidTimeZone("Marte/Olimpo")).toBe(false);
});
```

```ts
// tests/unit/lib/calendar.test.ts
import { buildMonthCalendar } from "lib/calendar";

test("december 2026 starts on Tuesday and never marks an empty day", () => {
  const cells = buildMonthCalendar({
    year: 2026,
    month: 12,
    daysWithMoments: new Set(["2026-12-01", "2026-12-03"]),
    todayKey: "2026-12-03",
  });
  expect(cells.slice(0, 2)).toEqual([null, null]);
  expect(cells).toHaveLength(33);
  expect(cells[2]).toEqual({
    key: "2026-12-01",
    day: 1,
    label: "1º de dezembro",
    hasMoment: true,
    isToday: false,
    isFuture: false,
  });
  expect(cells[3]).toMatchObject({ key: "2026-12-02", hasMoment: false });
  expect(cells[4]).toMatchObject({
    key: "2026-12-03",
    hasMoment: true,
    isToday: true,
  });
  expect(cells[5]).toMatchObject({ key: "2026-12-04", isFuture: true });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx jest tests/unit/lib`
Expected: FAIL, com `Cannot find module 'lib/dates'`.

- [ ] **Step 3: Implementar `lib/dates.ts` e `lib/calendar.ts`**

Formatação com `Intl.DateTimeFormat("pt-BR", { timeZone })`. Conversões de fuso com `TZDate` de `@date-fns/tz`. O dia 1 sempre como "1º".

- [ ] **Step 4: Rodar e ver passar**

Run: `npx jest tests/unit/lib`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib tests/unit/lib package.json package-lock.json
git commit -m "feat: datas em pt-BR e calendário do mês"
```

---

### Task 6: Momentos: modelo, validação e predicado de visibilidade

**Files:**

- Create: `infra/migrations/<timestamp>_moments.sql`, `models/authorization/moments.ts`, `models/moment.ts`
- Test: `tests/unit/models/authorization.test.ts`, `tests/integration/models/moment.test.ts`

**Interfaces:**

- Consumes: `Viewer` (Task 4), `Precision`, `normalizeOccurredAt`, `isValidTimeZone`, `dayKey` (Task 5), `ValidationError` e `NotFoundError` (Task 1).
- Produces:
  - `visibleMomentSql(alias: string, viewerParam: string): string`. Na M1 devolve `(${alias}.deleted_at IS NULL AND ${alias}.author_id = ${viewerParam})`. Recusa (lança `Error`) `alias` fora de `/^[a-z_]+$/` ou `viewerParam` fora de `/^\$\d+$/`. Toda leitura de momento passa por aqui; a M3 acrescenta as concessões.
  - Tipos `MomentKind = "thought" | "idea"`; `SongSnapshot = { provider: "itunes" | "deezer" | "manual"; providerId: string | null; title: string; artist: string; album: string | null; artworkUrl: string | null; url: string | null }`; `Moment = { id: string; authorId: string; kind: MomentKind; body: string; occurredAt: Date; occurredTz: string; occurredPrecision: Precision; song: SongSnapshot | null; createdAt: Date; updatedAt: Date }`; `MomentInput = { kind: MomentKind; body: string; occurredAt?: Date; occurredPrecision?: Precision; occurredTz?: string; song?: SongSnapshot | null }`; `BODY_MAX = 10000`.
  - `validateMomentInput(input: MomentInput, now: Date): Required<MomentInput>`: tira espaços das pontas do texto, usa `now`, `"minute"` e `DEFAULT_TZ` como padrões e normaliza `occurredAt` pela precisão.
  - `createMoment(viewer, input, now?)`, `updateMoment(viewer, id, input, now?)`, `deleteMoment(viewer, id)` (marca `deleted_at`), `restoreMoment(viewer, id)`, `findMomentForViewer(viewer, id)`, `listDiary(viewer, options?: { cursor?: string | null; limit?: number; day?: string })` → `{ items: Moment[]; nextCursor: string | null }` (padrão 30; `day` (`AAAA-MM-DD`) começa a lista no fim daquele dia, para o "Voltar a um dia"; cursor em base64url de `occurredAt|id`; ordem `occurred_at DESC, id DESC`) e `listMomentDays(viewer, options: { from: Date; to: Date; tz: string }): Promise<Set<string>>` (só precisões de minuto e de dia).
  - Escrever, apagar e restaurar só valem para o autor. Um `id` que não é UUID vira `NotFoundError`, nunca 500.
  - Mensagens exatas de `ValidationError`: "Escreva alguma coisa antes de guardar.", "O texto passou de 10.000 caracteres.", "A data não pode estar no futuro.", "Escolha uma data a partir de 1900.", "Fuso horário inválido.", "Tipo de momento inválido." e "Precisão de data inválida.".

Migração:

```sql
-- Up Migration
CREATE TABLE moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('thought', 'idea')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 10000),
  occurred_at timestamptz NOT NULL,
  occurred_tz text NOT NULL DEFAULT 'America/Sao_Paulo',
  occurred_precision text NOT NULL DEFAULT 'minute' CHECK (occurred_precision IN ('minute', 'day', 'month', 'year')),
  context_song jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX moments_author_occurred_idx ON moments (author_id, occurred_at DESC, id DESC) WHERE deleted_at IS NULL;

-- Down Migration
DROP TABLE moments;
```

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/integration/models/moment.test.ts
import {
  createMoment,
  deleteMoment,
  findMomentForViewer,
  listDiary,
  listMomentDays,
  restoreMoment,
} from "models/moment";
import { NotFoundError, ValidationError } from "infra/errors";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T15:00:00Z");
let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

test("only the author reads a moment; others get 404", async () => {
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "  Ouvindo a chuva.  " },
    NOW,
  );
  expect(moment).toMatchObject({
    authorId: ana.id,
    body: "Ouvindo a chuva.",
    occurredPrecision: "minute",
    occurredTz: "America/Sao_Paulo",
    song: null,
  });
  await expect(findMomentForViewer(ana, moment.id)).resolves.toMatchObject({
    id: moment.id,
  });
  await expect(findMomentForViewer(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(findMomentForViewer(ana, "nao-e-uuid")).rejects.toBeInstanceOf(
    NotFoundError,
  );
  expect((await listDiary(bia)).items).toEqual([]);
});

test("validation speaks Portuguese", async () => {
  const fail = (input: object) =>
    createMoment(ana, { kind: "thought", body: "ok", ...input } as never, NOW);
  await expect(fail({ body: "   " })).rejects.toThrow(
    "Escreva alguma coisa antes de guardar.",
  );
  await expect(fail({ body: "a".repeat(10001) })).rejects.toThrow(
    "O texto passou de 10.000 caracteres.",
  );
  await expect(
    fail({ occurredAt: new Date("2026-12-03T15:06:00Z") }),
  ).rejects.toThrow("A data não pode estar no futuro.");
  await expect(
    fail({ occurredAt: new Date("1899-12-31T12:00:00Z") }),
  ).rejects.toThrow("Escolha uma data a partir de 1900.");
  await expect(fail({ occurredTz: "Marte/Olimpo" })).rejects.toBeInstanceOf(
    ValidationError,
  );
});

test("retroactive dates keep their precision and hostile text is stored as is", async () => {
  const old = await createMoment(
    ana,
    {
      kind: "idea",
      body: "<script>alert(1)</script>",
      occurredAt: new Date("2019-06-20T18:00:00Z"),
      occurredPrecision: "year",
    },
    NOW,
  );
  expect(old.occurredAt.toISOString()).toBe("2019-01-01T03:00:00.000Z");
  expect(old.body).toBe("<script>alert(1)</script>");
});

test("delete hides and restore brings back", async () => {
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "Talvez apague." },
    NOW,
  );
  await deleteMoment(ana, moment.id);
  await expect(findMomentForViewer(ana, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(deleteMoment(bia, moment.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(restoreMoment(ana, moment.id)).resolves.toMatchObject({
    id: moment.id,
  });
});

test("the diary pages by occurred date with a cursor", async () => {
  for (let index = 0; index < 35; index++) {
    await createMoment(
      ana,
      {
        kind: "thought",
        body: `Dia ${index}`,
        occurredAt: new Date(Date.UTC(2026, 10, 1, 12) + index * 3600_000),
      },
      NOW,
    );
  }
  const first = await listDiary(ana);
  expect(first.items).toHaveLength(30);
  expect(first.items[0].body).toBe("Dia 34");
  const second = await listDiary(ana, { cursor: first.nextCursor });
  expect(second.items.map((item) => item.body)).toEqual([
    "Dia 4",
    "Dia 3",
    "Dia 2",
    "Dia 1",
    "Dia 0",
  ]);
  expect(second.nextCursor).toBeNull();
});

test("days for the calendar follow the local time zone", async () => {
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Tarde da noite",
      occurredAt: new Date("2026-12-03T02:30:00Z"),
    },
    NOW,
  );
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Almoço",
      occurredAt: new Date("2026-12-03T15:00:00Z"),
    },
    NOW,
  );
  await createMoment(
    ana,
    {
      kind: "thought",
      body: "Um mês inteiro",
      occurredAt: new Date("2026-11-10T12:00:00Z"),
      occurredPrecision: "month",
    },
    NOW,
  );
  await createMoment(
    bia,
    {
      kind: "thought",
      body: "De outra pessoa",
      occurredAt: new Date("2026-12-01T12:00:00Z"),
    },
    NOW,
  );
  const days = await listMomentDays(ana, {
    from: new Date("2026-11-01T03:00:00Z"),
    to: new Date("2027-01-01T03:00:00Z"),
    tz: "America/Sao_Paulo",
  });
  expect([...days].sort()).toEqual(["2026-12-02", "2026-12-03"]);
});
```

`tests/unit/models/authorization.test.ts`: `visibleMomentSql("m", "$1")` é igual a `(m.deleted_at IS NULL AND m.author_id = $1)`; `visibleMomentSql("m; DROP", "$1")` e `visibleMomentSql("m", "1")` lançam erro.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/unit/models/authorization.test.ts tests/integration/models/moment.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar a migração, o predicado e `models/moment.ts`**

Assinaturas e mensagens da seção Interfaces. Toda consulta de leitura junta `WHERE ${visibleMomentSql("m", "$1")}` com o `viewer.id` em `$1`.

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: momentos privados com data retroativa e predicado único de visibilidade"
```

---

### Task 7: Diário: linha do tempo, composer e estado vazio

**Files:**

- Create: `lib/shortcuts.ts`, `models/moment-form.ts`, `app/(app)/diario/page.tsx` (completa), `app/(app)/diario/actions.ts`, `app/(app)/diario/novo/page.tsx`, `app/(app)/diario/[id]/editar/page.tsx`, `components/composer/Composer.tsx`, `components/moment/MomentCard.tsx`, `components/badge/AudienceBadge.tsx`, `components/diary/JumpToDay.tsx`, `app/(app)/eu/page.tsx`, `components/diary/EmptyState.tsx`, `components/nav/BottomNav.tsx`
- Modify: `app/(app)/layout.tsx` (barra inferior)
- Test: `tests/unit/lib/shortcuts.test.ts`, `tests/unit/models/moment-form.test.ts`, `tests/integration/pages/diario.test.ts`

**Interfaces:**

- Consumes: `createMoment`, `updateMoment`, `deleteMoment`, `restoreMoment`, `findMomentForViewer`, `listDiary`, `listMomentDays` (Task 6); `buildMonthCalendar`, `formatGroupLabel`, `formatTime`, `groupKey`, `dayKey`, `zonedInputToDate` (Task 5); `requireViewer` (Task 4).
- Produces:
  - `type Shortcut = "musica" | "data"` e `detectShortcut(text: string): { shortcut: Shortcut; text: string } | null`: reconhece uma última linha que seja exatamente `/música`, `/musica` ou `/data` e devolve o texto sem ela.
  - `momentInputFromForm(formData: FormData): MomentInput`: lê os campos `body`, `kind`, `occurred_local`, `occurred_precision` e `occurred_tz`. A música entra na Task 9.
  - `type ActionResult = { ok: true } | { ok: false; message: string }`; ações `createMomentAction`, `updateMomentAction`, `deleteMomentAction` e `restoreMomentAction`. Cada uma chama `requireViewer()` e o model, e depois `revalidatePath("/diario")`. Excluir redireciona para `/diario?desfazer=<id>`, que mostra "Momento excluído." com o botão "Desfazer".

Interface, seguindo `design/mockups/index.html` (telas 1 e 2):

- `/diario`: no topo, a marca (Q de xícara no modo Café, t de taça no Vinho), o título do diário e a data de hoje; à direita, o ícone "Voltar a um dia" e o avatar (iniciais e cor) levando a `/eu`. Não há mosaico na tela inicial. Convite "Puxa uma cadeira. O que ficou de hoje?" (no Vinho: "Serve uma taça. Conta aí: como foi o dia?") com o selo "Só eu" levando a `/diario/novo`; grupos por `groupKey` com `formatGroupLabel`; hora com `formatTime` só na precisão de minuto; selo "Só eu" em cada momento; menu com "Editar" e "Excluir"; no fim, "Ver mais antigos" (link com `?cursor=`).
- Estado vazio, textos exatos: "Tudo aqui é privado.", "Seu diário começa vazio e só você lê. Quando quiser, cada momento pode ser dividido com quem você escolher.", um exemplo ("Acordei antes do despertador e fiquei ouvindo a chuva.") e o botão "Escrever meu primeiro momento".
- Composer: placeholder "O que ficou de hoje?"; escolha "Pensamento" ou "Ideia"; chip de data ("Agora", que abre data/hora e a precisão: "Dia e hora", "Só o dia", "Só o mês", "Só o ano"); selo fixo "Só eu"; botão "Guardar". O fuso vem de `Intl.DateTimeFormat().resolvedOptions().timeZone`. `/data` abre o chip de data; `/música` fica pronto para a Task 9.
- "Voltar a um dia" (`JumpToDay`): painel com o mês de `buildMonthCalendar`, setas para meses anteriores e "Ir para hoje"; dias com momentos são links para `/diario?dia=AAAA-MM-DD`, e os outros são texto comum.
- `/eu`: avatar com iniciais e cor, nome, título do diário e bio, com o formulário de edição; o seletor de modo Café/Vinho (guardado em cookie); os links para `/conta`.
- Barra inferior da M1: Diário, Busca, Escrever (no centro) e Eu.

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/unit/lib/shortcuts.test.ts
import { detectShortcut } from "lib/shortcuts";

test("recognizes a shortcut on the last line only", () => {
  expect(detectShortcut("Hoje fiz pão\n/música")).toEqual({
    shortcut: "musica",
    text: "Hoje fiz pão",
  });
  expect(detectShortcut("/musica")).toEqual({ shortcut: "musica", text: "" });
  expect(detectShortcut("Ontem\n/data")).toEqual({
    shortcut: "data",
    text: "Ontem",
  });
  expect(detectShortcut("falei /música no meio")).toBeNull();
  expect(detectShortcut("/filme")).toBeNull();
});
```

```ts
// tests/unit/models/moment-form.test.ts
import { momentInputFromForm } from "models/moment-form";

test("reads the composer fields in the person's time zone", () => {
  const form = new FormData();
  form.set("body", "Pão torto e perfeito");
  form.set("kind", "thought");
  form.set("occurred_local", "2026-12-03T10:12");
  form.set("occurred_precision", "minute");
  form.set("occurred_tz", "America/Sao_Paulo");
  expect(momentInputFromForm(form)).toEqual({
    body: "Pão torto e perfeito",
    kind: "thought",
    occurredAt: new Date("2026-12-03T13:12:00Z"),
    occurredPrecision: "minute",
    occurredTz: "America/Sao_Paulo",
  });
});
```

```ts
// tests/integration/pages/diario.test.ts
import { createMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

let cookie: string;
let viewer: Awaited<ReturnType<typeof orchestrator.createUser>>;
const diary = async () =>
  (await fetch("http://localhost:3000/diario", { headers: { cookie } })).text();

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  viewer = await orchestrator.createUser({
    email: "ana@quintal.local",
    name: "Ana",
  });
  await orchestrator.grantAllConsents(viewer.id);
  ({ cookie } = await orchestrator.signInAs("ana@quintal.local"));
});

test("an empty diary welcomes instead of asking to follow people", async () => {
  const html = await diary();
  expect(html).toContain("Tudo aqui é privado.");
  expect(html).toContain("Escrever meu primeiro momento");
});

test("moments show escaped, under Hoje, marked Só eu", async () => {
  await createMoment(viewer, {
    kind: "thought",
    body: '<script>alert(1)</script><img src=x onerror="alert(2)">',
  });
  const html = await diary();
  expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  expect(html).not.toContain("<script>alert(1)</script>");
  expect(html).not.toContain('onerror="alert(2)"');
  expect(html).toContain("Hoje");
  expect(html).toContain("Só eu");
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/unit/lib/shortcuts.test.ts tests/unit/models/moment-form.test.ts tests/integration/pages/diario.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar páginas, componentes, ações e as funções puras**

Assinaturas e textos da seção Interfaces. Estilos com as variáveis de `design/tokens.css`; nada de cor solta.

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Ver no navegador**

Run: `npm run dev`, entre pelo link do Mailpit (`http://localhost:8025`) e escreva três momentos: um agora, um com "Só o mês" e um com `/data` para ontem.
Expected: grupos "Hoje", "Ontem" e o mês; o painel "Voltar a um dia" leva direto a ontem; o selo "Só eu" em todos; excluir e desfazer funcionam.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: diário com linha do tempo, composer, voltar a um dia e estado vazio"
```

---

### Task 8: Busca em português

**Files:**

- Create: `infra/migrations/<timestamp>_moments_search.sql`, `models/search.ts`, `app/(app)/busca/page.tsx`, `app/(app)/busca/actions.ts`
- Test: `tests/integration/models/search.test.ts`

**Interfaces:**

- Consumes: `visibleMomentSql`, `Moment` (Task 6).
- Produces:
  - `searchMoments(viewer: Viewer, q: string, options?: { limit?: number }): Promise<Moment[]>`: termo sem espaços nas pontas; vazio devolve `[]`; mais de 200 caracteres vira `ValidationError({ message: "Use até 200 caracteres na busca." })`. Usa `websearch_to_tsquery('public.pt_unaccent', $2)` e ordena por `ts_rank` e depois `occurred_at DESC`. Padrão de 30 resultados.
  - `searchAction(prev, formData)` → `{ ok: true; results: { id: string; body: string; occurredAt: string; occurredPrecision: Precision; occurredTz: string }[] } | { ok: false; message: string }`. A página `/busca` mostra os resultados sem mexer na URL.

Migração:

```sql
-- Up Migration
CREATE TEXT SEARCH CONFIGURATION public.pt_unaccent (COPY = pg_catalog.portuguese);
ALTER TEXT SEARCH CONFIGURATION public.pt_unaccent
  ALTER MAPPING FOR hword, hword_part, word WITH public.unaccent, portuguese_stem;

ALTER TABLE moments ADD COLUMN search_tsv tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('public.pt_unaccent', body), 'A') ||
  setweight(to_tsvector('public.pt_unaccent', coalesce(context_song ->> 'title', '') || ' ' || coalesce(context_song ->> 'artist', '')), 'B')
) STORED;
CREATE INDEX moments_search_idx ON moments USING gin (search_tsv);

-- Down Migration
DROP INDEX moments_search_idx;
ALTER TABLE moments DROP COLUMN search_tsv;
DROP TEXT SEARCH CONFIGURATION public.pt_unaccent;
```

- [ ] **Step 1: Escrever o teste (falha)**

```ts
// tests/integration/models/search.test.ts
import { createMoment, deleteMoment } from "models/moment";
import { searchMoments } from "models/search";
import orchestrator from "tests/orchestrator";

let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;
const bodies = async (q: string, viewer = ana) =>
  (await searchMoments(viewer, q)).map((moment) => moment.body);

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await createMoment(ana, {
    kind: "thought",
    body: "Primeira vez fazendo pão de fermentação natural.",
  });
  await createMoment(ana, {
    kind: "idea",
    body: "Ler os livros da estante antes de comprar outro.",
  });
  await createMoment(ana, {
    kind: "thought",
    body: "Fim de tarde.",
    song: {
      provider: "manual",
      providerId: null,
      title: "Clube da Esquina nº 2",
      artist: "Milton Nascimento",
      album: null,
      artworkUrl: null,
      url: null,
    },
  });
  const gone = await createMoment(ana, {
    kind: "thought",
    body: "Pão que apaguei.",
  });
  await deleteMoment(ana, gone.id);
  await createMoment(bia, { kind: "thought", body: "O pão da Bia." });
});

test("ignores accents and finds plurals", async () => {
  expect(await bodies("pao fermentacao")).toEqual([
    "Primeira vez fazendo pão de fermentação natural.",
  ]);
  expect(await bodies("PÃO")).toEqual([
    "Primeira vez fazendo pão de fermentação natural.",
  ]);
  expect(await bodies("livro")).toEqual([
    "Ler os livros da estante antes de comprar outro.",
  ]);
});

test("finds by the song of the moment", async () => {
  expect(await bodies("milton")).toEqual(["Fim de tarde."]);
});

test("never shows deleted moments or someone else's", async () => {
  expect(await bodies("pão", bia)).toEqual(["O pão da Bia."]);
});

test.each(['"', "&", ":*", "!!!", "🍞", "   ", ""])(
  "does not break on %j",
  async (q) => {
    await expect(searchMoments(ana, q)).resolves.toEqual(expect.any(Array));
  },
);
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/integration/models/search.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar a migração, o model e a página**

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: busca em português que ignora acentos e não expõe os termos"
```

---

### Task 9: Música do momento

**Files:**

- Create: `infra/migrations/<timestamp>_app_rate_limits.sql`, `infra/music/itunes.ts`, `infra/music/deezer.ts`, `models/music.ts`, `app/api/v1/music/search/route.ts`, `components/composer/MusicPicker.tsx`, `tests/fixtures/itunes-search.json`, `tests/fixtures/deezer-search.json`
- Modify: `models/rate-limit.ts` (`consumeRateLimit`), `models/moment-form.ts` (campo `song`), `components/composer/Composer.tsx` (atalho `/música` e chip de música), `components/moment/MomentCard.tsx` (linha da música), `next.config.ts` (`images.remotePatterns`)
- Test: `tests/unit/infra/music.test.ts`, `tests/unit/models/music.test.ts`, `tests/integration/models/rate-limit.test.ts`, `tests/integration/api/v1/music/search.test.ts`

**Interfaces:**

- Consumes: `SongSnapshot` (Task 6), `ServiceError`, `ValidationError`, `RateLimitError`, `UnauthorizedError` e `withErrorHandling` (Task 1), `getViewer` (Task 4).
- Produces:
  - `searchItunes(term: string, fetchImpl?: typeof fetch): Promise<SongSnapshot[]>`: `GET https://itunes.apple.com/search?term=<termo>&media=music&entity=song&country=BR&limit=8`, com timeout de 4 s. Mapeia `trackId` → `providerId` (string), `trackName` → `title`, `artistName` → `artist`, `collectionName` → `album`, `artworkUrl100` com `100x100bb` trocado por `300x300bb` → `artworkUrl` e `trackViewUrl` → `url`. Resposta fora de 2xx ou erro de rede vira `ServiceError`.
  - `searchDeezer(term: string, fetchImpl?: typeof fetch): Promise<SongSnapshot[]>`: `GET https://api.deezer.com/search?q=<termo>&limit=8`; mapeia `id`, `title`, `artist.name`, `album.title`, `album.cover_medium` e `link`.
  - `searchSongs(viewer: Viewer, q: string, deps?: { itunes?: typeof searchItunes; deezer?: typeof searchDeezer }): Promise<SongSnapshot[]>`: termo de 1 a 100 caracteres; consome `music:${viewer.id}` (30 por 60 s); tenta o iTunes e, se der `ServiceError`, o Deezer. Se os dois falharem: `ServiceError({ message: "A busca de músicas está indisponível agora. Você pode escrever o nome da música à mão." })`.
  - `parseSongSnapshot(value: unknown): SongSnapshot | null`: `null`, `undefined` ou `""` devolvem `null`. Exige `provider` válido e `title`/`artist` com 1 a 200 caracteres. `artworkUrl` só com `https` em `*.mzstatic.com` ou `*.dzcdn.net`. `url` só com `https` em `music.apple.com`, `www.deezer.com`, `deezer.com`, `open.spotify.com`, `music.youtube.com`, `www.youtube.com` ou `youtu.be`. Descarta chaves extras (como `previewUrl`). Qualquer outra coisa vira `ValidationError({ message: "Música inválida." })`.
  - `consumeRateLimit(key: string, limit: { windowSeconds: number; max: number }, now?: Date): Promise<void>`: lança `RateLimitError` quando passa do máximo.
  - `POST /api/v1/music/search` com `{ q }` → 200 `{ results: SongSnapshot[] }` | 400 | 401 | 429 | 503.
  - `next.config.ts`: `images.remotePatterns` para `https://*.mzstatic.com/**` e `https://*.dzcdn.net/**`.

Migração e o SQL do limite (a janela reinicia sozinha):

```sql
-- Up Migration
CREATE TABLE app_rate_limits (
  key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  count integer NOT NULL
);

-- Down Migration
DROP TABLE app_rate_limits;
```

```sql
INSERT INTO app_rate_limits (key, window_started_at, count) VALUES ($1, $2, 1)
ON CONFLICT (key) DO UPDATE SET
  count = CASE WHEN app_rate_limits.window_started_at <= $2 - make_interval(secs => $3) THEN 1 ELSE app_rate_limits.count + 1 END,
  window_started_at = CASE WHEN app_rate_limits.window_started_at <= $2 - make_interval(secs => $3) THEN $2 ELSE app_rate_limits.window_started_at END
RETURNING count;
```

- [ ] **Step 1: Escrever os testes (falham)**

`tests/fixtures/itunes-search.json` tem um resultado: `trackId 1440833098`, `trackName "Águas de Março"`, `artistName "Elis Regina & Tom Jobim"`, `collectionName "Elis & Tom"`, `artworkUrl100 "https://is1-ssl.mzstatic.com/image/thumb/x/100x100bb.jpg"`, `trackViewUrl "https://music.apple.com/br/album/x"` e `previewUrl "https://audio-ssl.itunes.apple.com/x.m4a"`. `tests/fixtures/deezer-search.json` tem um resultado equivalente.

```ts
// tests/unit/infra/music.test.ts
import { searchItunes } from "infra/music/itunes";
import { ServiceError } from "infra/errors";
import fixture from "tests/fixtures/itunes-search.json";

test("maps iTunes results to a snapshot without audio previews", async () => {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json(fixture));
  const [song] = await searchItunes("águas de março", fetchImpl);
  expect(song).toEqual({
    provider: "itunes",
    providerId: "1440833098",
    title: "Águas de Março",
    artist: "Elis Regina & Tom Jobim",
    album: "Elis & Tom",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/x/300x300bb.jpg",
    url: "https://music.apple.com/br/album/x",
  });
  const url = new URL(fetchImpl.mock.calls[0][0]);
  expect(Object.fromEntries(url.searchParams)).toEqual({
    term: "águas de março",
    media: "music",
    entity: "song",
    country: "BR",
    limit: "8",
  });
});

test("a failing provider becomes a ServiceError", async () => {
  await expect(
    searchItunes(
      "x",
      jest.fn().mockResolvedValue(new Response("", { status: 503 })),
    ),
  ).rejects.toBeInstanceOf(ServiceError);
});
```

```ts
// tests/unit/models/music.test.ts
import { parseSongSnapshot, searchSongs } from "models/music";
import { ServiceError } from "infra/errors";

jest.mock("models/rate-limit", () => ({ consumeRateLimit: jest.fn() }));
const viewer = {
  id: "u1",
  email: "ana@quintal.local",
  name: "Ana",
  role: "member" as const,
};
const song = {
  provider: "deezer",
  providerId: "1",
  title: "Trem das Cores",
  artist: "Caetano Veloso",
  album: null,
  artworkUrl: null,
  url: null,
} as const;

test("falls back to Deezer when iTunes is down", async () => {
  const itunes = jest.fn().mockRejectedValue(new ServiceError());
  const deezer = jest.fn().mockResolvedValue([song]);
  await expect(
    searchSongs(viewer, "trem das cores", { itunes, deezer }),
  ).resolves.toEqual([song]);
});

test("explains what to do when both are down", async () => {
  const down = jest.fn().mockRejectedValue(new ServiceError());
  await expect(
    searchSongs(viewer, "x", { itunes: down, deezer: down }),
  ).rejects.toThrow(
    "A busca de músicas está indisponível agora. Você pode escrever o nome da música à mão.",
  );
});

test("only accepts safe snapshots", () => {
  expect(parseSongSnapshot("")).toBeNull();
  expect(
    parseSongSnapshot({ ...song, previewUrl: "https://audio/x.m4a" }),
  ).toEqual(song);
  expect(() =>
    parseSongSnapshot({ ...song, url: "javascript:alert(1)" }),
  ).toThrow("Música inválida.");
  expect(() =>
    parseSongSnapshot({ ...song, artworkUrl: "https://evil.example/x.jpg" }),
  ).toThrow("Música inválida.");
  expect(() => parseSongSnapshot({ ...song, title: "" })).toThrow(
    "Música inválida.",
  );
});
```

```ts
// tests/integration/models/rate-limit.test.ts
import { consumeRateLimit } from "models/rate-limit";
import { RateLimitError } from "infra/errors";
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("allows 30 per minute, then waits for the next window", async () => {
  const now = new Date("2026-12-03T12:00:00Z");
  for (let call = 0; call < 30; call++)
    await consumeRateLimit("music:u1", { windowSeconds: 60, max: 30 }, now);
  await expect(
    consumeRateLimit("music:u1", { windowSeconds: 60, max: 30 }, now),
  ).rejects.toBeInstanceOf(RateLimitError);
  await expect(
    consumeRateLimit(
      "music:u1",
      { windowSeconds: 60, max: 30 },
      new Date("2026-12-03T12:01:01Z"),
    ),
  ).resolves.toBeUndefined();
});
```

`tests/integration/api/v1/music/search.test.ts` (sem chamar a internet): sem cookie, 401; com sessão e `{ q: "" }`, 400; com sessão e uma linha em `app_rate_limits` para `music:<id>` com `count = 30` e janela atual, 429.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/unit/infra/music.test.ts tests/unit/models/music.test.ts tests/integration/models/rate-limit.test.ts tests/integration/api/v1/music`
Expected: FAIL.

- [ ] **Step 3: Implementar os provedores, o model, a rota e o seletor**

`MusicPicker`: busca com espera de 400 ms; lista com capa (`next/image`), título e artista; "Escrever à mão" abre campos de título e artista (`provider: "manual"`) e aceita um link colado. A escolha vira um chip e vai em um campo oculto `song` (JSON). `momentInputFromForm` passa esse campo por `parseSongSnapshot`. `/música` no composer abre o seletor. O `MomentCard` mostra "♪ título — artista".

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Ver no navegador**

Run: `npm run dev`; escreva `/música`, busque "águas de março" e guarde.
Expected: a capa vem por `/_next/image`, sem pedido direto ao `mzstatic.com` na aba Rede, e o momento mostra a música.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: música do momento com busca no iTunes e reserva no Deezer"
```

---

### Task 10: Exportar meus dados

**Files:**

- Create: `models/export.ts`, `app/api/v1/me/export/route.ts`, `app/(app)/conta/page.tsx`
- Modify: `package.json` (`fflate`)
- Test: `tests/unit/models/export.test.ts`, `tests/integration/api/v1/me/export.test.ts`

**Interfaces:**

- Consumes: `Moment` e `listDiary`/consultas do autor (Task 6), `recordAuditEvent` (Task 4), `withErrorHandling` (Task 1), `getViewer` (Task 4).
- Produces:
  - `momentToMarkdown(moment: Moment): string`: front matter com valores em JSON (`id`, `tipo` "pensamento"/"ideia", `quando` em ISO com o deslocamento do fuso do momento, `precisao` "minuto"/"dia"/"mês"/"ano", `fuso` e `musica` "título — artista" ou `null`), uma linha em branco e o texto, literal.
  - `buildExport(viewer: Viewer, now?: Date): Promise<{ filename: string; bytes: Uint8Array }>`: `filename` é `quintal-AAAA-MM-DD.zip` (data em São Paulo). O ZIP tem `quintal.json` (`{ formato: "quintal-export/1", exportado_em, conta: { email, nome, criada_em }, consentimentos, momentos }`), um arquivo por momento em `momentos/AAAA/MM/AAAA-MM-DD-HHmm-<8 primeiros do id>.md` e um `LEIA-ME.txt` explicando os formatos. Só momentos não excluídos do próprio `viewer`.
  - `GET /api/v1/me/export` → 200 com `Content-Type: application/zip`, `Content-Disposition: attachment; filename="<filename>"` e `Cache-Control: private, no-store`; registra `export.downloaded`; sem sessão, 401.
  - `/conta` mostra "Baixar meus dados" com a frase "Um arquivo .zip com tudo o que você escreveu, em Markdown e JSON."

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/unit/models/export.test.ts
import { momentToMarkdown } from "models/export";

test("hostile text stays literal after the front matter", () => {
  const markdown = momentToMarkdown({
    id: "6f1c1f9e-0000-4000-8000-000000000000",
    authorId: "u1",
    kind: "thought",
    body: "---\nfoo: bar\n<script>x</script>",
    occurredAt: new Date("2026-12-03T10:12:00Z"),
    occurredTz: "America/Sao_Paulo",
    occurredPrecision: "minute",
    song: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const [, frontMatter, ...rest] = markdown.split("---\n");
  expect(frontMatter).toContain('id: "6f1c1f9e-0000-4000-8000-000000000000"');
  expect(frontMatter).toContain('quando: "2026-12-03T07:12:00-03:00"');
  expect(frontMatter).toContain('tipo: "pensamento"');
  expect(markdown.endsWith("---\nfoo: bar\n<script>x</script>\n")).toBe(true);
  expect(rest.length).toBeGreaterThan(0);
});
```

```ts
// tests/integration/api/v1/me/export.test.ts
import { unzipSync, strFromU8 } from "fflate";
import database from "infra/database";
import { createMoment, deleteMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

const URL = "http://localhost:3000/api/v1/me/export";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("downloads only my own moments, privately", async () => {
  const ana = await orchestrator.createUser({
    email: "ana@quintal.local",
    name: "Ana",
  });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  await createMoment(ana, { kind: "thought", body: "Fica no export." });
  await deleteMoment(
    ana,
    (await createMoment(ana, { kind: "thought", body: "Excluído." })).id,
  );
  await createMoment(bia, { kind: "thought", body: "Da Bia." });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");

  const response = await fetch(URL, { headers: { cookie } });
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("content-disposition")).toMatch(
    /^attachment; filename="quintal-\d{4}-\d{2}-\d{2}\.zip"$/,
  );

  const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
  const json = JSON.parse(strFromU8(files["quintal.json"]));
  expect(json.formato).toBe("quintal-export/1");
  expect(
    json.momentos.map((moment: { texto: string }) => moment.texto),
  ).toEqual(["Fica no export."]);
  expect(
    Object.keys(files).filter((name) => name.startsWith("momentos/")),
  ).toHaveLength(1);
  expect(Object.keys(files)).toContain("LEIA-ME.txt");

  const audit = await database.query(
    "SELECT action FROM audit_events WHERE user_id = $1",
    [ana.id],
  );
  expect(audit.rows.map((row) => row.action)).toContain("export.downloaded");
});

test("requires a session", async () => {
  expect((await fetch(URL)).status).toBe(401);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/unit/models/export.test.ts tests/integration/api/v1/me`
Expected: FAIL.

- [ ] **Step 3: Implementar o model, a rota e a página `/conta`**

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: exportação completa em Markdown e JSON"
```

---

### Task 11: Excluir conta com carência e rotina diária

**Files:**

- Create: `infra/migrations/<timestamp>_deletion_requests.sql`, `models/account-deletion.ts`, `app/(app)/conta/actions.ts`, `app/api/v1/cron/daily/route.ts`, `components/account/DeletionBanner.tsx`
- Modify: `app/(app)/conta/page.tsx`, `app/(app)/layout.tsx` (aviso), `vercel.json` (cron)
- Test: `tests/integration/models/account-deletion.test.ts`, `tests/integration/api/v1/cron/daily.test.ts`

**Interfaces:**

- Consumes: `sendEmail` (Task 2), `recordAuditEvent` (Task 4), `UnauthorizedError` e `withErrorHandling` (Task 1).
- Produces:
  - `GRACE_DAYS = 7`.
  - `requestDeletion(viewer: Viewer, now?: Date): Promise<{ scheduledFor: Date }>`: cria ou reabre o pedido, apaga todas as sessões da pessoa, registra `deletion.requested` e manda o e-mail com assunto "Sua conta no Quintal será excluída em 7 dias", que traz a data e explica que basta entrar de novo para cancelar.
  - `cancelDeletion(viewer: Viewer): Promise<void>` (registra `deletion.canceled`) e `getPendingDeletion(userId: string): Promise<{ scheduledFor: Date } | null>`.
  - `runDueDeletions(now?: Date): Promise<number>`: apaga os usuários com pedido vencido e não cancelado; o resto vai em cascata.
  - `purgeDeletedMoments(now?: Date): Promise<number>`: apaga de vez momentos excluídos há mais de 30 dias.
  - `GET /api/v1/cron/daily`: exige `Authorization: Bearer ${CRON_SECRET}`, senão 401; roda as duas rotinas e devolve `{ deleted_accounts: number; purged_moments: number }`.
  - `vercel.json` ganha `"crons": [{ "path": "/api/v1/cron/daily", "schedule": "0 6 * * *" }]` (03:00 em São Paulo).
  - `/conta`: "Excluir minha conta" com a frase "Sua conta e tudo o que você escreveu serão apagados em 7 dias. Até lá, é só entrar de novo para cancelar." A confirmação pede que a pessoa digite `excluir`. Aviso no layout: "Sua conta será excluída em {n} dias." com o botão "Cancelar exclusão".

Migração:

```sql
-- Up Migration
CREATE TABLE deletion_requests (
  user_id text PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  requested_at timestamptz NOT NULL DEFAULT now(),
  scheduled_for timestamptz NOT NULL,
  canceled_at timestamptz
);

-- Down Migration
DROP TABLE deletion_requests;
```

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/integration/models/account-deletion.test.ts
import database from "infra/database";
import {
  cancelDeletion,
  getPendingDeletion,
  purgeDeletedMoments,
  requestDeletion,
  runDueDeletions,
} from "models/account-deletion";
import { createMoment, deleteMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

const NOW = new Date("2026-12-03T12:00:00Z");
const count = async (table: string) =>
  (await database.query(`SELECT count(*)::int AS total FROM ${table}`)).rows[0]
    .total;

beforeEach(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  await orchestrator.deleteAllEmails();
});

test("schedules in 7 days, signs out everywhere and warns by email", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  await orchestrator.deleteAllEmails();

  expect(await requestDeletion(ana, NOW)).toEqual({
    scheduledFor: new Date("2026-12-10T12:00:00Z"),
  });
  const page = await fetch("http://localhost:3000/diario", {
    headers: { cookie },
    redirect: "manual",
  });
  expect(page.headers.get("location")).toContain("/entrar");
  expect((await orchestrator.getLastEmail())?.subject).toBe(
    "Sua conta no Quintal será excluída em 7 dias",
  );

  await cancelDeletion(ana);
  expect(await getPendingDeletion(ana.id)).toBeNull();
});

test("deletes everything after the grace period, and the email stops working", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await createMoment(ana, { kind: "thought", body: "Vai embora junto." }, NOW);
  await requestDeletion(ana, NOW);
  expect(await runDueDeletions(new Date("2026-12-10T11:59:00Z"))).toBe(0);
  expect(await runDueDeletions(new Date("2026-12-10T12:01:00Z"))).toBe(1);
  expect(await count("users")).toBe(0);
  expect(await count("moments")).toBe(0);

  await orchestrator.deleteAllEmails();
  await fetch("http://localhost:3000/api/auth/sign-in/magic-link", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "10.1.1.1",
    },
    body: JSON.stringify({
      email: "ana@quintal.local",
      callbackURL: "/diario",
    }),
  });
  expect(await orchestrator.getLastEmail()).toBeNull();
});

test("deleted moments are purged after 30 days", async () => {
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  const moment = await createMoment(
    ana,
    { kind: "thought", body: "Apagado." },
    NOW,
  );
  await deleteMoment(ana, moment.id);
  await database.query("UPDATE moments SET deleted_at = $1 WHERE id = $2", [
    new Date("2026-11-01T00:00:00Z"),
    moment.id,
  ]);
  expect(await purgeDeletedMoments(NOW)).toBe(1);
});
```

`tests/integration/api/v1/cron/daily.test.ts`: sem cabeçalho, 401; com `Bearer somente-desenvolvimento`, 200 e `{ deleted_accounts: 0, purged_moments: 0 }`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/integration/models/account-deletion.test.ts tests/integration/api/v1/cron`
Expected: FAIL.

- [ ] **Step 3: Implementar o model, as ações, o aviso, a rota e o cron**

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: exclusão de conta com carência de 7 dias e rotina diária"
```

---

### Task 12: Cabeçalhos de segurança e CSP

**Files:**

- Create: `lib/security-headers.ts`, `proxy.ts`
- Test: `tests/unit/lib/security-headers.test.ts`, `tests/integration/security-headers.test.ts`

**Interfaces:**

- Produces:
  - `buildContentSecurityPolicy(nonce: string, options: { isDev: boolean }): string`. Em produção, exatamente:

```text
default-src 'self'; script-src 'self' 'nonce-{nonce}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests
```

    Em desenvolvimento, `script-src` ganha `'unsafe-eval'` e sai o `upgrade-insecure-requests`.

- `STATIC_SECURITY_HEADERS`: `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy: geolocation=(), camera=(), microphone=(), browsing-topics=()` e `Strict-Transport-Security: max-age=63072000; includeSubDomains`.
- `proxy(request: NextRequest): NextResponse` em `proxy.ts`: gera um nonce por requisição (`crypto.randomUUID()` em base64), coloca a CSP no cabeçalho da requisição (para o Next aplicar o nonce nos próprios scripts) e na resposta, junto com os cabeçalhos estáticos. O `config.matcher` deixa de fora `_next/static`, `_next/image` e `favicon.ico`.

- [ ] **Step 1: Escrever os testes (falham)**

```ts
// tests/unit/lib/security-headers.test.ts
import {
  buildContentSecurityPolicy,
  STATIC_SECURITY_HEADERS,
} from "lib/security-headers";

test("production CSP is strict and nonce-based", () => {
  const csp = buildContentSecurityPolicy("abc123", { isDev: false });
  expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toContain("unsafe-eval");
});

test("no geolocation, camera or microphone, and no referrer", () => {
  expect(STATIC_SECURITY_HEADERS["Permissions-Policy"]).toBe(
    "geolocation=(), camera=(), microphone=(), browsing-topics=()",
  );
  expect(STATIC_SECURITY_HEADERS["Referrer-Policy"]).toBe("no-referrer");
});
```

```ts
// tests/integration/security-headers.test.ts
import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

test("every page gets a fresh nonce that the scripts actually use", async () => {
  const first = await fetch("http://localhost:3000/entrar");
  const second = await fetch("http://localhost:3000/entrar");
  const nonceOf = (response: Response) =>
    response.headers
      .get("content-security-policy")
      ?.match(/'nonce-([^']+)'/)?.[1];
  const nonce = nonceOf(first);
  expect(nonce).toBeTruthy();
  expect(nonceOf(second)).not.toBe(nonce);
  expect(await first.text()).toContain(`nonce="${nonce}"`);
  expect(first.headers.get("referrer-policy")).toBe("no-referrer");
  expect(first.headers.get("x-frame-options")).toBe("DENY");
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- tests/unit/lib/security-headers.test.ts tests/integration/security-headers.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `lib/security-headers.ts` e `proxy.ts`**

- [ ] **Step 4: Rodar e ver passar e conferir o app inteiro**

Run: `npm test`
Expected: PASS em todas as suítes. No navegador, o console não mostra violações de CSP em `/entrar`, `/diario`, `/diario/novo` e `/busca`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: CSP com nonce e cabeçalhos de segurança"
```

---

### Task 13: Backup diário criptografado

**Files:**

- Create: `.github/workflows/backup.yaml`, `docs/runbooks/backup-e-restauracao.md`

**Interfaces:**

- Consumes: segredos do GitHub `DATABASE_URL_UNPOOLED`, `BACKUP_AGE_RECIPIENT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT` e `R2_BUCKET`.
- Produces: um objeto `quintal-AAAA-MM-DD.dump.age` por dia no bucket.

- [ ] **Step 1: Escrever o workflow**

`schedule: "0 7 * * *"` e `workflow_dispatch`. Passos: instalar o cliente do Postgres 17 (o mesmo major do Neon) e o `age`; rodar `pg_dump --format=custom --no-owner "$DATABASE_URL_UNPOOLED" | age -r "$BACKUP_AGE_RECIPIENT" > "quintal-$(date -u +%F).dump.age"`; enviar com `aws s3 cp ... --endpoint-url "$R2_ENDPOINT"`. Use `set -euo pipefail`; qualquer falha deixa o job vermelho. Nenhum passo imprime variável de ambiente.

- [ ] **Step 2: Escrever o runbook**

Cobre: gerar as chaves (`age-keygen -o quintal-backup.key`, guardadas fora do computador, por exemplo no gerenciador de senhas; só a chave pública vai para `BACKUP_AGE_RECIPIENT`); criar o bucket privado `quintal-backups` com regra de ciclo de vida de 14 dias e um token restrito a ele; cadastrar os segredos; e restaurar (`age -d -i quintal-backup.key arquivo.dump.age | pg_restore --no-owner -d "$DATABASE_URL"` no Postgres local), com um treino de restauração por mês.

- [ ] **Step 3: Você prepara o R2 e os segredos**

Siga o runbook: bucket, ciclo de vida, token, chaves `age` e segredos no GitHub.

- [ ] **Step 4: Verificar**

Run: `gh workflow run backup.yaml && gh run watch`
Expected: job verde e o arquivo do dia no bucket.

Run: o treino de restauração do runbook no Postgres local.
Expected: `SELECT count(*) FROM moments` igual ao da produção no horário do backup.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/backup.yaml docs/runbooks
git commit -m "ops: backup diário criptografado no R2"
```

---

### Task 14: Documentos LGPD, ADR e fechamento da M1

**Files:**

- Create: `docs/lgpd/plano-de-incidente.md`, `docs/lgpd/fornecedores.md`, `docs/lgpd/registro-de-tratamento.md`, `docs/adr/0002-meu-diario.md`

- [ ] **Step 1: Escrever os documentos**

- `plano-de-incidente.md`: detectar, conter, avaliar o risco, comunicar à ANPD e às pessoas afetadas em até 3 dias úteis quando houver risco relevante (Res. CD/ANPD 15/2024) e registrar; inclui quem faz o quê (você) e modelos de mensagem.
- `fornecedores.md`: Vercel, Neon (dados em São Paulo), Resend, Cloudflare R2 e GitHub (todos dos EUA); Apple iTunes Search (EUA) e Deezer (França), que recebem só o termo de busca de música e nenhum dado pessoal. Para cada um: dado tratado, finalidade e onde fica.
- `registro-de-tratamento.md`: categorias de dados, finalidades, bases legais (consentimento específico para dado sensível, art. 11, I), retenção (7 dias para exclusão, 30 dias para momentos excluídos e 14 dias de backup) e direitos.
- `0002-meu-diario.md`: as decisões da M1 e por quê (link mágico com cadastro fechado, tabelas do Better Auth em `snake_case`, busca por POST, capas pelo `next/image`, CSP com nonce, carência de 7 dias).

- [ ] **Step 2: Verificação final da M1**

Run: `npm test && npm run lint:prettier:check && npm run lint:eslint:check && npm run typecheck`
Expected: tudo verde, local e no PR.

Rode o Lighthouse (Chrome DevTools) em `/entrar`, `/diario` e `/diario/novo`, nos modos claro e escuro.
Expected: Acessibilidade ≥ 95 em todas, com as notas registradas no ADR 0002.

Faça o deploy do preview e entre com o seu e-mail (o Resend entrega para o dono da conta).
Expected: o link chega, as boas-vindas pedem os três consentimentos, e escrever, buscar, exportar e pedir e cancelar a exclusão funcionam.

- [ ] **Step 3: Commit e revisão**

```bash
git add docs
git commit -m "docs: LGPD e ADR da M1"
git push
```

Peça sua revisão do PR "M1: meu diário". Depois do merge, vem uma semana de uso real (o critério de pronto da M1).
