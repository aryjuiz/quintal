import {
  dayKey,
  formatGroupLabel,
  formatTime,
  longDayLabel,
  type Precision,
} from "lib/dates";

// A data do composer como a pessoa a vê, sem fuso: "AAAA-MM-DDTHH:MM",
// "AAAA-MM-DD", "AAAA-MM" ou "AAAA", conforme a precisão escolhida.

const SHAPES: { pattern: RegExp; fill: string }[] = [
  { pattern: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, fill: "" },
  { pattern: /^\d{4}-\d{2}-\d{2}$/, fill: "T00:00" },
  { pattern: /^\d{4}-\d{2}$/, fill: "-01T00:00" },
  { pattern: /^\d{4}$/, fill: "-01-01T00:00" },
];

const LENGTH: Record<Precision, number> = {
  minute: 16,
  day: 10,
  month: 7,
  year: 4,
};

/**
 * Completa a data até o minuto ("AAAA-MM-DDTHH:MM") e confere se ela existe
 * no calendário: 31 de fevereiro ou 25:61 dão null, nunca outra data.
 */
export function parseLocalInput(value: string): string | null {
  const shape = SHAPES.find(({ pattern }) => pattern.test(value));
  if (!shape) return null;
  const full = value + shape.fill;
  const [year, month, day, hour, minute] = full
    .split(/[-T:]/)
    .map((part) => Number(part));
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const sameParts =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute;
  return sameParts ? full : null;
}

/** A data de um momento no formato do campo da sua precisão. */
export function zonedInputValue(
  date: Date,
  tz: string,
  precision: Precision,
): string {
  const full = `${dayKey(date, tz)}T${formatTime(date, tz)}`;
  return full.slice(0, LENGTH[precision]);
}

/** Troca a precisão sem perder a data escolhida. */
export function reshapeLocalInput(value: string, precision: Precision): string {
  const full = parseLocalInput(value);
  return full === null ? "" : full.slice(0, LENGTH[precision]);
}

export function localInputType(
  precision: Precision,
): "datetime-local" | "date" | "month" | "number" {
  if (precision === "minute") return "datetime-local";
  if (precision === "day") return "date";
  if (precision === "month") return "month";
  return "number";
}

/** O texto do chip de data: "Agora" até a pessoa escolher outra. */
export function describeLocalInput(
  value: string,
  precision: Precision,
  currentYear: number,
): string {
  if (value === "") return "Agora";
  const full = parseLocalInput(value);
  if (full === null) return value;
  const [year, month, day] = full.slice(0, 10).split("-").map(Number);
  if (precision === "year") return String(year);
  if (precision === "month") return formatGroupLabel(full.slice(0, 7), "");
  const label = longDayLabel(year, month, day, year !== currentYear);
  return precision === "day" ? label : `${label}, ${full.slice(11)}`;
}
