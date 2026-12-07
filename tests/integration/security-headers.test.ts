import orchestrator from "tests/orchestrator";

const ORIGIN = "http://localhost:3000";

const nonceOf = (response: Response) =>
  response.headers
    .get("content-security-policy")
    ?.match(/'nonce-([^']+)'/)?.[1];

/** Toda tag <script> da página carrega o nonce da resposta. */
function expectEveryScriptToUse(html: string, nonce: string) {
  const scripts = html.match(/<script\b[^>]*>/g) ?? [];
  expect(scripts.length).toBeGreaterThan(0);
  for (const tag of scripts) expect(tag).toContain(`nonce="${nonce}"`);
}

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

test("every page gets a fresh nonce that the scripts actually use", async () => {
  const first = await fetch(`${ORIGIN}/entrar`);
  const second = await fetch(`${ORIGIN}/entrar`);
  const nonce = nonceOf(first);
  expect(nonce).toBeTruthy();
  expect(nonceOf(second)).not.toBe(nonce);
  expectEveryScriptToUse(await first.text(), nonce!);
  expect(first.headers.get("referrer-policy")).toBe("no-referrer");
  expect(first.headers.get("x-frame-options")).toBe("DENY");
  expect(first.headers.get("x-content-type-options")).toBe("nosniff");
  expect(first.headers.get("permissions-policy")).toContain("geolocation=()");
});

test("the feed prototype, with covers and motion, runs under the same CSP", async () => {
  const response = await fetch(`${ORIGIN}/prototipos/feed`);
  expect(response.status).toBe(200);
  const nonce = nonceOf(response);
  expect(nonce).toBeTruthy();
  const html = await response.text();
  expectEveryScriptToUse(html, nonce!);
  // As capas vêm do próprio Quintal, nunca direto das CDNs.
  expect(html).toContain("/_next/image?url=");
  expect(html).not.toMatch(/<img[^>]+src="https:\/\//);
});

test("the diary, behind the session, also gets the CSP", async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  const ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");
  const response = await fetch(`${ORIGIN}/diario`, {
    redirect: "manual",
    headers: { cookie },
  });
  expect(response.status).toBe(200);
  const nonce = nonceOf(response);
  expect(nonce).toBeTruthy();
  expectEveryScriptToUse(await response.text(), nonce!);
});

test("API responses carry the static headers too", async () => {
  const response = await fetch(`${ORIGIN}/api/v1/status`);
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
});
