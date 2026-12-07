import { buildMonthCalendar } from "lib/calendar";

test("december 2026 starts on Tuesday and never marks an empty day", () => {
  const cells = buildMonthCalendar({
    year: 2026,
    month: 12,
    daysWithMoments: new Set(["2026-12-01", "2026-12-03"]),
    todayKey: "2026-12-03",
  });
  expect(cells.slice(0, 2)).toEqual([null, null]);
  expect(cells).toHaveLength(33);
  expect(cells[2]).toEqual({
    key: "2026-12-01",
    day: 1,
    label: "1º de dezembro",
    hasMoment: true,
    isToday: false,
    isFuture: false,
  });
  expect(cells[3]).toMatchObject({ key: "2026-12-02", hasMoment: false });
  expect(cells[4]).toMatchObject({
    key: "2026-12-03",
    hasMoment: true,
    isToday: true,
  });
  expect(cells[5]).toMatchObject({ key: "2026-12-04", isFuture: true });
});
