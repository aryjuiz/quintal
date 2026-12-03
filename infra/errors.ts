type ErrorOptions = { message?: string; action?: string; cause?: unknown };

export type ErrorBody = {
  name: string;
  message: string;
  action: string;
  status_code: number;
};

export class AppError extends Error {
  readonly action: string;
  readonly statusCode: number;

  constructor(
    name: string,
    statusCode: number,
    defaults: { message: string; action: string },
    options: ErrorOptions = {},
  ) {
    super(options.message ?? defaults.message, { cause: options.cause });
    this.name = name;
    this.statusCode = statusCode;
    this.action = options.action ?? defaults.action;
  }

  toJSON(): ErrorBody {
    return {
      name: this.name,
      message: this.message,
      action: this.action,
      status_code: this.statusCode,
    };
  }
}

export class ValidationError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "ValidationError",
      400,
      {
        message: "Dados inválidos.",
        action: "Confira os campos e tente de novo.",
      },
      options,
    );
  }
}

export class UnauthorizedError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "UnauthorizedError",
      401,
      {
        message: "Você precisa entrar para continuar.",
        action: "Entre com seu e-mail.",
      },
      options,
    );
  }
}

export class NotFoundError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "NotFoundError",
      404,
      { message: "Não encontramos isso.", action: "Confira o endereço." },
      options,
    );
  }
}

export class RateLimitError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "RateLimitError",
      429,
      {
        message: "Muitas tentativas em pouco tempo.",
        action: "Espere um minuto e tente de novo.",
      },
      options,
    );
  }
}

export class InternalServerError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "InternalServerError",
      500,
      {
        message: "Algo deu errado do nosso lado.",
        action: "Tente de novo. Se continuar, avise quem cuida do Quintal.",
      },
      options,
    );
  }
}

export class ServiceError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "ServiceError",
      503,
      {
        message: "Um serviço externo não respondeu.",
        action: "Tente de novo em instantes.",
      },
      options,
    );
  }
}
