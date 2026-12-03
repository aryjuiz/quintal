import { AppError } from "infra/errors";

export const REDACTED = "[redigido]";

const SENSITIVE_KEY =
  /body|text|content|email|token|password|secret|cookie|authorization|query|^q$|url/i;

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactValue);
  if (value && typeof value === "object") {
    return redact(value as Record<string, unknown>);
  }
  return value;
}

export function redact(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    result[key] = SENSITIVE_KEY.test(key) ? REDACTED : redactValue(value);
  }
  return result;
}

function describeError(error: unknown): Record<string, unknown> {
  if (error instanceof AppError) {
    return { name: error.name, message: error.message };
  }
  const described: Record<string, unknown> = {
    name: error instanceof Error ? error.name : typeof error,
  };
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string" || typeof code === "number") {
    described.code = code;
  }
  return described;
}

function line(
  level: string,
  event: string,
  fields: Record<string, unknown> = {},
  extra: Record<string, unknown> = {},
): string {
  return JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...redact(fields),
    ...extra,
  });
}

export const logger = {
  info(event: string, fields?: Record<string, unknown>): void {
    console.log(line("info", event, fields));
  },
  warn(event: string, fields?: Record<string, unknown>): void {
    console.warn(line("warn", event, fields));
  },
  error(event: string, error: unknown, fields?: Record<string, unknown>): void {
    console.error(
      line("error", event, fields, { error: describeError(error) }),
    );
  },
};
