import orchestrator from "tests/orchestrator";

const URL = "http://localhost:3000/api/v1/status";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("GET /api/v1/status", () => {
  test("reports the database state", async () => {
    const response = await fetch(URL);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");

    const body = await response.json();
    expect(body.updated_at).toBe(new Date(body.updated_at).toISOString());
    expect(body.dependencies.database.version).toMatch(/^18\./);
    expect(body.dependencies.database.max_connections).toBe(100);
    expect(
      body.dependencies.database.opened_connections,
    ).toBeGreaterThanOrEqual(1);
    expect(body.dependencies.database.opened_connections).toBeLessThanOrEqual(
      10,
    );
  });

  test("handles a burst of 20 parallel requests", async () => {
    const responses = await Promise.all(
      Array.from({ length: 20 }, () => fetch(URL)),
    );
    expect(responses.map((response) => response.status)).toEqual(
      Array(20).fill(200),
    );
  });
});

describe("POST /api/v1/status", () => {
  test("is not allowed", async () => {
    const response = await fetch(URL, { method: "POST" });
    expect(response.status).toBe(405);
  });
});
