import { monthFromParam, dayFromParam } from "lib/diary-params";

const CURRENT = { year: 2026, month: 12 };

test("a month from the address must exist and not be in the future", () => {
  expect(monthFromParam("2026-11", CURRENT)).toEqual({ year: 2026, month: 11 });
  expect(monthFromParam("2026-12", CURRENT)).toEqual(CURRENT);
  for (const value of ["2027-01", "2026-13", "2026-00", "1899-12", "ontem"]) {
    expect(monthFromParam(value, CURRENT)).toBeNull();
  }
  expect(monthFromParam(undefined, CURRENT)).toBeNull();
});

test("a day from the address is kept only up to today", () => {
  expect(dayFromParam("2026-12-02", "2026-12-03")).toBe("2026-12-02");
  expect(dayFromParam("2026-12-04", "2026-12-03")).toBeNull();
  expect(dayFromParam("9999-12-31", "2026-12-03")).toBeNull();
  expect(dayFromParam("2026-2-1", "2026-12-03")).toBeNull();
  expect(dayFromParam(undefined, "2026-12-03")).toBeNull();
});
