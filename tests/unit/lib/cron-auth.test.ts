import { isCronAuthorized } from "lib/cron-auth";

const SECRET = "somente-desenvolvimento";

test("accepts exactly the bearer secret", () => {
  expect(isCronAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
});

test("refuses a missing, wrong or differently sized header", () => {
  expect(isCronAuthorized(null, SECRET)).toBe(false);
  expect(isCronAuthorized("", SECRET)).toBe(false);
  expect(isCronAuthorized(SECRET, SECRET)).toBe(false);
  expect(isCronAuthorized(`Bearer ${SECRET}x`, SECRET)).toBe(false);
  expect(isCronAuthorized("Bearer somente-desenvolvimentX", SECRET)).toBe(
    false,
  );
  expect(isCronAuthorized(`bearer ${SECRET}`, SECRET)).toBe(false);
});

test("fails closed when the secret is not set", () => {
  expect(isCronAuthorized("Bearer ", undefined)).toBe(false);
  expect(isCronAuthorized("Bearer ", "")).toBe(false);
  expect(isCronAuthorized("Bearer undefined", undefined)).toBe(false);
});
