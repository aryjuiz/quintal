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
  spy.mockRestore();
});
