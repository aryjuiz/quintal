import { sendEmail } from "infra/email";
import orchestrator from "tests/orchestrator";

beforeEach(async () => {
  await orchestrator.deleteAllEmails();
});

test("delivers to Mailpit in development", async () => {
  await sendEmail({
    to: "ana@quintal.local",
    subject: "Olá",
    text: "Corpo do e-mail",
  });
  const email = await orchestrator.getLastEmail();
  expect(email).toEqual({
    to: ["ana@quintal.local"],
    subject: "Olá",
    text: expect.stringContaining("Corpo do e-mail"),
  });
});
