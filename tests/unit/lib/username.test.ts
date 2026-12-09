import { ValidationError } from "infra/errors";
import {
  normalizeUsername,
  RESERVED_USERNAMES,
  validateUsername,
} from "lib/username";

test("normalizeUsername trims, drops one leading @ and lowercases", () => {
  expect(normalizeUsername(" @Ana ")).toBe("ana");
  expect(normalizeUsername("@@ana")).toBe("@ana");
  expect(normalizeUsername("ANA_9")).toBe("ana_9");
});

test("normalizeUsername composes accents (NFC) before lowercasing", () => {
  expect(normalizeUsername("João")).toBe("joão");
});

test("validateUsername accepts the normalized name", () => {
  expect(validateUsername(" @Ana_01 ")).toBe("ana_01");
  expect(validateUsername("abc")).toBe("abc");
  expect(validateUsername("a".repeat(20))).toBe("a".repeat(20));
});

test.each(["ab", "a".repeat(21), "ana.b", "joão", "ana b", ""])(
  "validateUsername refuses the format of %j",
  (input) => {
    expect(() => validateUsername(input)).toThrow(
      new ValidationError({
        message: "Use de 3 a 20 letras sem acento, números ou _.",
      }),
    );
  },
);

test("validateUsername refuses reserved names", () => {
  for (const reserved of RESERVED_USERNAMES) {
    // "eu" já cai no formato (menos de 3 letras); os outros, na lista.
    const message =
      reserved.length < 3
        ? "Use de 3 a 20 letras sem acento, números ou _."
        : "Esse nome não está disponível.";
    expect(() => validateUsername(`@${reserved}`)).toThrow(message);
  }
  expect(RESERVED_USERNAMES).toContain("admin");
});
