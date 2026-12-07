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
  spy.mockRestore();
});
