import { PASSWORD_LIMITED, passwordErrorMessage } from "lib/password-messages";

test("each known code has its own message in Portuguese", () => {
  expect(passwordErrorMessage({ code: "PASSWORD_TOO_SHORT" })).toBe(
    "A senha precisa de pelo menos 10 caracteres.",
  );
  expect(passwordErrorMessage({ code: "PASSWORD_COMPROMISED" })).toBe(
    "Essa senha já apareceu num vazamento. Escolha outra.",
  );
  expect(passwordErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
    "E-mail ou senha não conferem.",
  );
});

test("429 always reads as the attempts limit", () => {
  expect(passwordErrorMessage({ status: 429, code: "X" })).toBe(
    PASSWORD_LIMITED,
  );
});

test("an unknown code falls back to a calm message", () => {
  expect(passwordErrorMessage({ status: 500, code: "QUALQUER" })).toBe(
    "Não deu certo. Tente de novo.",
  );
  expect(passwordErrorMessage({})).toBe("Não deu certo. Tente de novo.");
});
