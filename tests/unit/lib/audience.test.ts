import { ValidationError } from "infra/errors";
import { AUDIENCES, parseAudience, widens } from "lib/audience";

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
