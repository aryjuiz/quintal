import {
  InternalServerError,
  NotFoundError,
  RateLimitError,
  ServiceError,
  UnauthorizedError,
  ValidationError,
} from "infra/errors";

const table = [
  [
    ValidationError,
    400,
    "Dados inválidos.",
    "Confira os campos e tente de novo.",
  ],
  [
    UnauthorizedError,
    401,
    "Você precisa entrar para continuar.",
    "Entre com seu e-mail.",
  ],
  [NotFoundError, 404, "Não encontramos isso.", "Confira o endereço."],
  [
    RateLimitError,
    429,
    "Muitas tentativas em pouco tempo.",
    "Espere um minuto e tente de novo.",
  ],
  [
    InternalServerError,
    500,
    "Algo deu errado do nosso lado.",
    "Tente de novo. Se continuar, avise quem cuida do Quintal.",
  ],
  [
    ServiceError,
    503,
    "Um serviço externo não respondeu.",
    "Tente de novo em instantes.",
  ],
] as const;

describe.each(table)("%p", (ErrorClass, status, message, action) => {
  test("has status code and default JSON", () => {
    const error = new ErrorClass();
    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(status);
    expect(error.toJSON()).toEqual({
      name: ErrorClass.name,
      message,
      action,
      status_code: status,
    });
  });

  test("accepts custom message, action and cause", () => {
    const cause = new Error("x");
    const error = new ErrorClass({ message: "X", action: "Y", cause });
    expect(error.toJSON().message).toBe("X");
    expect(error.toJSON().action).toBe("Y");
    expect(error.cause).toBe(cause);
  });
});

test("ValidationError message override", () => {
  expect(new ValidationError({ message: "X" }).toJSON().message).toBe("X");
});
