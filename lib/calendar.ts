import { longDayLabel } from "lib/dates";

export type CalendarCell = {
  key: string;
  day: number;
  label: string;
  hasMoment: boolean;
  isToday: boolean;
  isFuture: boolean;
};

export function buildMonthCalendar(input: {
  year: number;
  month: number; // 1-12
  daysWithMoments: ReadonlySet<string>;
  todayKey: string;
}): (CalendarCell | null)[] {
  const { year, month, daysWithMoments, todayKey } = input;
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (CalendarCell | null)[] = Array.from(
    { length: firstWeekday },
    () => null,
  );
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({
      key,
      day,
      label: longDayLabel(year, month, day, false),
      hasMoment: daysWithMoments.has(key),
      isToday: key === todayKey,
      isFuture: key > todayKey,
    });
  }
  return cells;
}
