import { sendEmail } from "infra/email";
import { ServiceError } from "infra/errors";
import { deliverMagicLink } from "models/magic-link";

jest.mock("infra/email", () => ({ sendEmail: jest.fn() }));
const send = jest.mocked(sendEmail);

const URL_WITH_TOKEN =
  "http://localhost:3000/api/auth/magic-link/verify?token=segredo123";

afterEach(() => {
  jest.restoreAllMocks();
  send.mockReset();
});

test("sends the link with the Quintal text", async () => {
  send.mockResolvedValue();
  await deliverMagicLink("ana@exemplo.com", URL_WITH_TOKEN);
  expect(send).toHaveBeenCalledWith({
    to: "ana@exemplo.com",
    subject: "Seu link para entrar no Quintal",
    text: expect.stringContaining(URL_WITH_TOKEN),
  });
});

test("a failing provider is logged, never thrown, and never leaks", async () => {
  const errors = jest.spyOn(console, "error").mockImplementation(() => {});
  send.mockRejectedValue(
    new ServiceError({ message: "Não foi possível enviar o e-mail agora." }),
  );
  await expect(
    deliverMagicLink("ana@exemplo.com", URL_WITH_TOKEN),
  ).resolves.toBeUndefined();
  const logged = errors.mock.calls.flat().join("\n");
  expect(JSON.parse(logged)).toMatchObject({
    level: "error",
    event: "auth.magic_link.send_failed",
  });
  expect(logged).not.toContain("ana@exemplo.com");
  expect(logged).not.toContain("segredo123");
});
