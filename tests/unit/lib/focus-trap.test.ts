import { wrapFocus } from "lib/focus-trap";

describe("wrapFocus", () => {
  test("does nothing in the middle of the list", () => {
    expect(wrapFocus(1, 4, false)).toBeNull();
    expect(wrapFocus(2, 4, true)).toBeNull();
  });

  test("Tab on the last element goes to the first", () => {
    expect(wrapFocus(3, 4, false)).toBe(0);
  });

  test("Shift+Tab on the first element goes to the last", () => {
    expect(wrapFocus(0, 4, true)).toBe(3);
  });

  test("when the focus is outside the list, Tab enters it", () => {
    expect(wrapFocus(-1, 4, false)).toBe(0);
    expect(wrapFocus(-1, 4, true)).toBe(3);
  });

  test("an empty list has nowhere to go", () => {
    expect(wrapFocus(-1, 0, false)).toBeNull();
  });
});
