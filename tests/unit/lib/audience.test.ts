import { ValidationError } from "infra/errors";
import {
  AUDIENCES,
  audienceLabel,
  audienceSentence,
  parseAudience,
  widens,
} from "lib/audience";

test("AUDIENCES lists the three options in order", () => {
  expect(AUDIENCES).toEqual(["private", "circle", "quintal"]);
});

test("parseAudience defaults to private and accepts the three values", () => {
  expect(parseAudience(undefined)).toBe("private");
  expect(parseAudience("")).toBe("private");
  expect(parseAudience("circle")).toBe("circle");
  expect(parseAudience("quintal")).toBe("quintal");
  expect(parseAudience("private")).toBe("private");
});

test("parseAudience rejects anything else", () => {
  for (const value of ["public", "Circle", null, 1, {}, ["circle"]]) {
    expect(() => parseAudience(value)).toThrow(ValidationError);
  }
});

test("widens is true only when the audience grows", () => {
  expect(widens("private", "circle")).toBe(true);
  expect(widens("circle", "quintal")).toBe(true);
  expect(widens("private", "quintal")).toBe(true);
  expect(widens("quintal", "circle")).toBe(false);
  expect(widens("circle", "private")).toBe(false);
  expect(widens("circle", "circle")).toBe(false);
});

const people = (...names: string[]) =>
  names.map((name, i) => ({ id: `id-${i}`, name, username: null }));

test("audienceLabel names the three audiences", () => {
  expect(audienceLabel("private")).toBe("Só eu");
  expect(audienceLabel("circle")).toBe("Círculo");
  expect(audienceLabel("quintal")).toBe("Público");
});

test("audienceSentence says who will read, without numbers", () => {
  expect(audienceSentence("private", [])).toBe("Só você vai ler.");
  expect(audienceSentence("circle", people("Ana", "Bia"))).toBe(
    "Seu círculo vai ler: Ana e Bia.",
  );
  expect(audienceSentence("circle", people("Ana", "Bia", "Caio"))).toBe(
    "Seu círculo vai ler: Ana, Bia e Caio.",
  );
  expect(
    audienceSentence("circle", people("Ana", "Bia", "Caio", "Davi", "Eva")),
  ).toBe("Ana, Bia, Caio e mais gente do seu círculo vão ler.");
  expect(audienceSentence("circle", [])).toBe(
    "Seu círculo ainda está vazio. Só você vai ler.",
  );
  expect(audienceSentence("quintal", [])).toBe(
    "Quem tem conta no Quintal vai ler.",
  );
});
