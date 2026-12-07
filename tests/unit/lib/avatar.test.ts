import { avatarTone, initials } from "lib/avatar";

test("initials come from the first and last names", () => {
  expect(initials("Ana")).toBe("A");
  expect(initials("ana lúcia")).toBe("AL");
  expect(initials("  Maria da Silva Souza ")).toBe("MS");
  expect(initials("Élis")).toBe("É");
  expect(initials("")).toBe("?");
});

test("the color is stable for the same person", () => {
  expect(avatarTone("abc")).toBe(avatarTone("abc"));
  expect(["a", "b", "c"]).toContain(avatarTone("xyz"));
});
