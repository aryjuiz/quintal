import {
  dayKey,
  formatGroupLabel,
  formatTime,
  groupKey,
  isValidTimeZone,
  normalizeOccurredAt,
  zonedInputToDate,
} from "lib/dates";

const SP = "America/Sao_Paulo";

test("23:30 in São Paulo stays on the local day", () => {
  expect(dayKey(new Date("2026-12-03T02:30:00Z"), SP)).toBe("2026-12-02");
  expect(groupKey(new Date("2026-12-03T02:30:00Z"), "minute", SP)).toBe(
    "2026-12-02",
  );
  expect(groupKey(new Date("2026-12-03T02:30:00Z"), "day", SP)).toBe(
    "2026-12-02",
  );
  expect(
    normalizeOccurredAt(
      new Date("2026-12-03T02:30:00Z"),
      "day",
      SP,
    ).toISOString(),
  ).toBe("2026-12-02T03:00:00.000Z");
});

test("local input becomes the right instant", () => {
  expect(zonedInputToDate("2026-12-03T07:12", SP).toISOString()).toBe(
    "2026-12-03T10:12:00.000Z",
  );
});

test("precision truncates in the local time zone", () => {
  const date = new Date("2019-11-15T13:45:30Z");
  expect(normalizeOccurredAt(date, "minute", SP).toISOString()).toBe(
    "2019-11-15T13:45:00.000Z",
  );
  expect(normalizeOccurredAt(date, "day", SP).toISOString()).toBe(
    "2019-11-15T03:00:00.000Z",
  );
  expect(normalizeOccurredAt(date, "month", SP).toISOString()).toBe(
    "2019-11-01T03:00:00.000Z",
  );
  // 1 Jan 2019 was daylight saving time in São Paulo (GMT-02), so 02:00Z.
  expect(normalizeOccurredAt(date, "year", SP).toISOString()).toBe(
    "2019-01-01T02:00:00.000Z",
  );
  expect(groupKey(date, "month", SP)).toBe("2019-11");
  expect(groupKey(date, "year", SP)).toBe("2019");
});

test("group labels read like a diary", () => {
  const today = "2026-12-03";
  expect(formatGroupLabel("2026-12-03", today)).toBe("Hoje");
  expect(formatGroupLabel("2026-12-02", today)).toBe("Ontem");
  expect(formatGroupLabel("2026-11-28", today)).toBe("28 de novembro");
  expect(formatGroupLabel("2025-11-28", today)).toBe("28 de novembro de 2025");
  expect(formatGroupLabel("2026-12-01", today)).toBe("1º de dezembro");
  expect(formatGroupLabel("2019-11", today)).toBe("novembro de 2019");
  expect(formatGroupLabel("2019", today)).toBe("2019");
});

test("time uses a 24-hour clock in the moment's time zone", () => {
  expect(formatTime(new Date("2026-12-03T10:12:00Z"), SP)).toBe("07:12");
  expect(formatTime(new Date("2026-12-03T21:40:00Z"), SP)).toBe("18:40");
});

test("time zones are validated", () => {
  expect(isValidTimeZone(SP)).toBe(true);
  expect(isValidTimeZone("Marte/Olimpo")).toBe(false);
  expect(isValidTimeZone("")).toBe(false);
});
