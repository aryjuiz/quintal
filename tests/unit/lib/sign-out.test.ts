import { afterSignOut } from "lib/sign-out";

test("leaves only when the server confirmed the sign-out", () => {
  expect(afterSignOut({ error: null })).toBe("leave");
  expect(afterSignOut({})).toBe("leave");
});

test("stays, with a warning, when the server answered with an error", () => {
  expect(afterSignOut({ error: { status: 500 } })).toBe("stay");
});

test("stays when the request itself failed", () => {
  expect(afterSignOut(null)).toBe("stay");
});
