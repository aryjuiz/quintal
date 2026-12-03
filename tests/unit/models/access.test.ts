import { normalizeEmail } from "models/access";

test("normalizeEmail trims and lowercases", () => {
  expect(normalizeEmail("  Ana@Ex.COM ")).toBe("ana@ex.com");
});
