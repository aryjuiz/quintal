import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";
const CHAOS = "http://localhost:8025/api/v1/chaos";

const ask = (email: string, ip: string) =>
  fetch(`${ORIGIN}/api/auth/sign-in/magic-link`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
      origin: ORIGIN,
    },
    body: JSON.stringify({ email, callbackURL: "/diario" }),
  });

// O Mailpit recusa todo destinatário: é o provedor de e-mail fora do ar.
const setRecipientFailure = (probability: number) =>
  fetch(CHAOS, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      Recipient: { ErrorCode: 451, Probability: probability },
    }),
  });

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  expect((await setRecipientFailure(100)).status).toBe(200);
});

afterAll(async () => {
  // O envio sai depois da resposta: espera a tentativa (recusada) acontecer
  // antes de religar o Mailpit, para o e-mail não chegar atrasado depois.
  await new Promise((resolve) => setTimeout(resolve, 1000));
  await setRecipientFailure(0);
});

test("a failing email provider never tells who has an account", async () => {
  const known = await ask("admin@quintal.local", "10.7.0.1");
  const unknown = await ask("estranho@exemplo.com", "10.7.0.2");
  expect(known.status).toBe(200);
  expect(unknown.status).toBe(known.status);
  expect(await unknown.json()).toEqual(await known.json());
});
