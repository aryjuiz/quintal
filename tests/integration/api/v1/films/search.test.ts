import database from "infra/database";
import orchestrator from "tests/orchestrator";

// Nenhum teste aqui chega ao TMDB: todos param antes da busca (sessão,
// consentimento, termo ou limite).

const URL = "http://localhost:3000/api/v1/films/search";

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
  const response = await search({ q: "central do brasil" });
  expect(response.status).toBe(401);
  expect((await response.json()).name).toBe("UnauthorizedError");
});

test("signed in but without the consents: 401, never a redirect", async () => {
  const response = await search({ q: "central do brasil" }, cookie);
  expect(response.status).toBe(401);
  expect(response.headers.get("location")).toBeNull();
});

describe("with a session and the consents", () => {
  beforeAll(async () => {
    await orchestrator.grantAllConsents(userId);
  });

  test("an empty term is a 400", async () => {
    const response = await search({ q: "" }, cookie);
    expect(response.status).toBe(400);
    expect((await response.json()).name).toBe("ValidationError");
  });

  test("a body that is not JSON is a 400", async () => {
    const response = await search("q=x", cookie);
    expect(response.status).toBe(400);
  });

  test("over 30 searches in the current window: 429", async () => {
    await database.query({
      text: `INSERT INTO app_rate_limits (key, window_started_at, count)
             VALUES ($1, now(), 30)
           ON CONFLICT (key) DO UPDATE SET window_started_at = now(), count = 30`,
      values: [`films:${userId}`],
    });
    const response = await search({ q: "central do brasil" }, cookie);
    expect(response.status).toBe(429);
    expect((await response.json()).name).toBe("RateLimitError");
  });
});

test("GET is not allowed: the term never goes in the address", async () => {
  const response = await fetch(`${URL}?q=x`, { headers: { cookie } });
  expect(response.status).toBe(405);
});
