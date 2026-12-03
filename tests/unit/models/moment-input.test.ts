import { ValidationError } from "infra/errors";
import { validateMomentInput } from "models/moment";

const NOW = new Date("2026-12-03T15:00:00Z");
const base = { kind: "thought" as const, body: "ok" };
const validate = (input: object) =>
  validateMomentInput({ ...base, ...input } as never, NOW);

test("defaults: now, minute precision, São Paulo and no song", () => {
  expect(validate({})).toEqual({
    kind: "thought",
    body: "ok",
    occurredAt: NOW,
    occurredPrecision: "minute",
    occurredTz: "America/Sao_Paulo",
    song: null,
  });
});

test("unknown kinds, precisions and zones are refused", () => {
  expect(() => validate({ kind: "rant" })).toThrow("Tipo de momento inválido.");
  expect(() => validate({ occurredPrecision: "week" })).toThrow(
    "Precisão de data inválida.",
  );
  expect(() => validate({ occurredTz: "Marte/Olimpo" })).toThrow(
    "Fuso horário inválido.",
  );
  expect(() => validate({ occurredTz: "" })).toThrow("Fuso horário inválido.");
});

test("the body counts characters as people see them", () => {
  expect(validate({ body: "🌧".repeat(10000) }).body).toHaveLength(20000);
  expect(() => validate({ body: "🌧".repeat(10001) })).toThrow(
    "O texto passou de 10.000 caracteres.",
  );
  expect(() => validate({ body: undefined })).toThrow(
    "Escreva alguma coisa antes de guardar.",
  );
});

test("dates: five minutes of slack, 1900 in the chosen zone, never invalid", () => {
  const fiveMinutes = new Date(NOW.getTime() + 5 * 60_000);
  expect(validate({ occurredAt: fiveMinutes }).occurredAt).toEqual(fiveMinutes);
  expect(() =>
    validate({ occurredAt: new Date(fiveMinutes.getTime() + 1) }),
  ).toThrow("A data não pode estar no futuro.");
  // 1900-01-01 02:00 em UTC ainda é 1899 em São Paulo.
  const newYear = new Date("1900-01-01T02:00:00Z");
  expect(() => validate({ occurredAt: newYear })).toThrow(
    "Escolha uma data a partir de 1900.",
  );
  expect(
    validate({ occurredAt: newYear, occurredTz: "UTC" }).occurredAt,
  ).toEqual(newYear);
  expect(() => validate({ occurredAt: new Date("nada") })).toThrow(
    ValidationError,
  );
  expect(() => validate({ occurredAt: "2026-12-01" })).toThrow(ValidationError);
});

test("the occurred date is normalized by its precision", () => {
  const day = validate({
    occurredAt: new Date("2026-12-03T02:30:00Z"),
    occurredPrecision: "day",
  });
  expect(day.occurredAt.toISOString()).toBe("2026-12-02T03:00:00.000Z");
});

test("a song must be an object or null; its details are checked later", () => {
  const song = {
    provider: "manual",
    providerId: null,
    title: "Águas de Março",
    artist: "Artista",
    album: null,
    artworkUrl: null,
    url: null,
  };
  expect(validate({ song }).song).toEqual(song);
  expect(validate({ song: null }).song).toBeNull();
  expect(() => validate({ song: "Águas de Março" })).toThrow(ValidationError);
  expect(() => validate({ song: [song] })).toThrow(ValidationError);
});
