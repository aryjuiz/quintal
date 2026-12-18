import database from "infra/database";
import orchestrator from "tests/orchestrator";

// Nenhum teste aqui chega ao Photon: todos param antes da busca (sessão,
// consentimento, precisão, termo curto ou limite).

const URL = "http://localhost:3000/api/v1/places/search";

const search = (body: unknown, cookie?: string) =>
  fetch(URL, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

let cookie: string;
let userId: string;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  await orchestrator.createUser({ email: "ana@quintal.local" });
  ({ cookie, userId } = await orchestrator.signInAs("ana@quintal.local"));
});

test("without a session: 401, never a redirect", async () => {
  const response = await search({ q: "paraty", precision: "city" });
  expect(response.status).toBe(401);
  expect((await response.json()).name).toBe("UnauthorizedError");
});

test("signed in but without the consents: 401", async () => {
  const response = await search({ q: "paraty", precision: "city" }, cookie);
  expect(response.status).toBe(401);
  expect(response.headers.get("location")).toBeNull();
});

describe("with a session and the consents", () => {
  beforeAll(async () => {
    await orchestrator.grantAllConsents(userId);
  });

  test("a short term is an empty list, private and uncached", async () => {
    const response = await search({ q: "a", precision: "point" }, cookie);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ results: [] });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  test("an unknown precision, a long term or a body that is not JSON is a 400", async () => {
    for (const body of [
      { q: "paraty", precision: "rua" },
      { q: "paraty" },
      { q: "x".repeat(101), precision: "city" },
      "q=x",
    ]) {
      const response = await search(body, cookie);
      expect(response.status).toBe(400);
      expect((await response.json()).name).toBe("ValidationError");
    }
  });

  test("over 30 searches in the current window: 429", async () => {
    await database.query({
      text: `INSERT INTO app_rate_limits (key, window_started_at, count)
             VALUES ($1, now(), 30)
             ON CONFLICT (key) DO UPDATE SET window_started_at = now(), count = 30`,
      values: [`places:${userId}`],
    });
    const response = await search({ q: "paraty", precision: "city" }, cookie);
    expect(response.status).toBe(429);
    expect((await response.json()).name).toBe("RateLimitError");
  });
});

test("GET is not allowed: the term never goes in the address", async () => {
  const response = await fetch(`${URL}?q=x`, { headers: { cookie } });
  expect(response.status).toBe(405);
});
