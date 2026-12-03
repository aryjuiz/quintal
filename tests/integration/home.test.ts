import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

test("GET / renders the Portuguese shell", async () => {
  const response = await fetch("http://localhost:3000/");
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain('lang="pt-BR"');
  expect(html).toContain("Quintal");
});
