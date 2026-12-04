import { formatGroupLabel } from "lib/dates";

const weekdayFormat = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  timeZone: "UTC",
});

function previousDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

// What the margin shows for a group: a big figure, a small caption and the
// full accessible name. Month and year groups never invent a day.
export function marginDate(
  key: string,
  todayKey: string,
): { big: string; small: string; label: string } {
  const label = formatGroupLabel(key, todayKey);
  if (/^\d{4}$/.test(key)) return { big: key, small: "", label };
  const [y, m, d] = key.split("-").map(Number);
  if (/^\d{4}-\d{2}$/.test(key)) {
    return {
      big: monthFormat.format(Date.UTC(y, m - 1, 1)),
      small: String(y),
      label,
    };
  }
  const weekday = weekdayFormat
    .format(Date.UTC(y, m - 1, d))
    .replace("-feira", "");
  let small = weekday;
  if (y !== Number(todayKey.slice(0, 4))) small = `${weekday}, ${y}`;
  else if (key === todayKey) small = `${weekday}, hoje`;
  else if (key === previousDayKey(todayKey)) small = `${weekday}, ontem`;
  return { big: String(d), small, label };
}
