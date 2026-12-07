import { sendEmail } from "infra/email";
import { ServiceError } from "infra/errors";
import {
  daysUntil,
  deliverDeletionNotice,
  isDeletionConfirmed,
} from "models/account-deletion";

jest.mock("infra/email", () => ({ sendEmail: jest.fn() }));
const send = jest.mocked(sendEmail);

afterEach(() => {
  jest.restoreAllMocks();
  send.mockReset();
});

test("the confirmation is the word excluir, trimmed, in any case", () => {
  expect(isDeletionConfirmed("excluir")).toBe(true);
  expect(isDeletionConfirmed("  Excluir ")).toBe(true);
  expect(isDeletionConfirmed("EXCLUIR")).toBe(true);
  expect(isDeletionConfirmed("")).toBe(false);
  expect(isDeletionConfirmed("excluí")).toBe(false);
  expect(isDeletionConfirmed("excluir conta")).toBe(false);
  expect(isDeletionConfirmed(null)).toBe(false);
  expect(isDeletionConfirmed(new Blob(["excluir"]))).toBe(false);
});

test("counts whole days left, rounding up and never below one", () => {
  const now = new Date("2026-12-03T12:00:00Z");
  expect(daysUntil(new Date("2026-12-10T12:00:00Z"), now)).toBe(7);
  expect(daysUntil(new Date("2026-12-10T11:00:00Z"), now)).toBe(7);
  expect(daysUntil(new Date("2026-12-03T13:00:00Z"), now)).toBe(1);
  expect(daysUntil(new Date("2026-12-01T12:00:00Z"), now)).toBe(1);
});

test("the email gives the date in São Paulo and says how to cancel", async () => {
  send.mockResolvedValue();
  await deliverDeletionNotice(
    "ana@exemplo.com",
    new Date("2026-12-10T12:00:00Z"),
  );
  expect(send).toHaveBeenCalledTimes(1);
  const message = send.mock.calls[0][0];
  expect(message.to).toBe("ana@exemplo.com");
  expect(message.subject).toBe("Sua conta no Quintal será excluída em 7 dias");
  expect(message.text).toContain("a partir de 10 de dezembro de 2026");
  expect(message.text).toContain(
    "Até lá, é só entrar de novo e tocar em Cancelar exclusão.",
  );
});

test("a failing provider is logged without data and never thrown", async () => {
  const errors = jest.spyOn(console, "error").mockImplementation(() => {});
  send.mockRejectedValue(new ServiceError());
  await expect(
    deliverDeletionNotice("ana@exemplo.com", new Date("2026-12-10T12:00:00Z")),
  ).resolves.toBeUndefined();
  const logged = errors.mock.calls.flat().join("\n");
  expect(JSON.parse(logged)).toMatchObject({
    level: "error",
    event: "account.deletion_notice.send_failed",
  });
  expect(logged).not.toContain("ana@exemplo.com");
});
