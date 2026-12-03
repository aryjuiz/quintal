import { TZDate } from "@date-fns/tz";

export const DEFAULT_TZ = "America/Sao_Paulo";

export type Precision = "minute" | "day" | "month" | "year";

export function isValidTimeZone(tz: string): boolean {
  if (typeof tz !== "string" || tz === "") return false;
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const pad = (n: number, size = 2) => String(n).padStart(size, "0");

function localParts(date: Date, tz: string) {
  const z = new TZDate(date.getTime(), tz);
  return {
    year: z.getFullYear(),
    month: z.getMonth(), // 0-11
    day: z.getDate(),
    hour: z.getHours(),
    minute: z.getMinutes(),
  };
}

export function dayKey(date: Date, tz: string): string {
  const p = localParts(date, tz);
  return `${pad(p.year, 4)}-${pad(p.month + 1)}-${pad(p.day)}`;
}

export function zonedInputToDate(local: string, tz: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return new Date(NaN);
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  return new Date(
    new TZDate(year, month - 1, day, hour, minute, 0, 0, tz).getTime(),
  );
}

export function normalizeOccurredAt(
  date: Date,
  precision: Precision,
  tz: string,
): Date {
  const p = localParts(date, tz);
  const month = precision === "year" ? 0 : p.month;
  const day = precision === "year" || precision === "month" ? 1 : p.day;
  const hour = precision === "minute" ? p.hour : 0;
  const minute = precision === "minute" ? p.minute : 0;
  return new Date(
    new TZDate(p.year, month, day, hour, minute, 0, 0, tz).getTime(),
  );
}

export function groupKey(date: Date, precision: Precision, tz: string): string {
  const key = dayKey(date, tz);
  if (precision === "month") return key.slice(0, 7);
  if (precision === "year") return key.slice(0, 4);
  return key;
}

// Formats a calendar date (no clock, no zone) so the machine's zone is irrelevant.
const utcFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", { ...options, timeZone: "UTC" });

const monthYearFormat = utcFormat({ month: "long", year: "numeric" });
const dayMonthFormat = utcFormat({ month: "long" });

export function longDayLabel(
  year: number,
  month: number,
  day: number,
  withYear: boolean,
): string {
  const monthName = dayMonthFormat.format(Date.UTC(year, month - 1, 1));
  const dayText = day === 1 ? "1º" : String(day);
  return `${dayText} de ${monthName}${withYear ? ` de ${year}` : ""}`;
}

function previousDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

export function formatGroupLabel(key: string, todayKey: string): string {
  if (/^\d{4}$/.test(key)) return key;
  if (/^\d{4}-\d{2}$/.test(key)) {
    const [y, m] = key.split("-").map(Number);
    return monthYearFormat.format(Date.UTC(y, m - 1, 1));
  }
  if (key === todayKey) return "Hoje";
  if (key === previousDayKey(todayKey)) return "Ontem";
  const [y, m, d] = key.split("-").map(Number);
  return longDayLabel(y, m, d, y !== Number(todayKey.slice(0, 4)));
}

export function formatTime(date: Date, tz: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}
