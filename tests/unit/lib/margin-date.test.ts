import { marginDate } from "lib/margin-date";

test("a day shows the number and the weekday", () => {
  expect(marginDate("2026-12-03", "2026-12-04")).toEqual({
    big: "3",
    small: "quinta, ontem",
    label: "Ontem",
  });
  expect(marginDate("2026-12-04", "2026-12-04").small).toBe("sexta, hoje");
  expect(marginDate("2026-11-28", "2026-12-04")).toMatchObject({
    big: "28",
    small: "sábado",
  });
});

test("another year carries the year", () => {
  expect(marginDate("2025-12-24", "2026-12-04").small).toBe("quarta, 2025");
});

test("month and year precision never invent a day", () => {
  expect(marginDate("2026-11", "2026-12-04")).toMatchObject({
    big: "nov.",
    small: "2026",
  });
  expect(marginDate("2025", "2026-12-04")).toMatchObject({
    big: "2025",
    small: "",
  });
});
