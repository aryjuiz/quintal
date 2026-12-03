// Parâmetros de /diario vindos da URL. Qualquer coisa fora de forma é
// ignorada (null): a página volta ao começo em vez de falhar.

export type MonthKey = { year: number; month: number };

export const monthParam = ({ year, month }: MonthKey): string =>
  `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;

/** `?mes=AAAA-MM`, de 1900 até o mês atual. */
export function monthFromParam(
  value: string | undefined,
  current: MonthKey,
): MonthKey | null {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const key = { year: Number(match[1]), month: Number(match[2]) };
  if (key.month < 1 || key.month > 12 || key.year < 1900) return null;
  return monthParam(key) <= monthParam(current) ? key : null;
}

/** `?dia=AAAA-MM-DD`, até hoje (o model confere se o dia existe). */
export function dayFromParam(
  value: string | undefined,
  todayKey: string,
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return null;
  return value! <= todayKey ? value! : null;
}
