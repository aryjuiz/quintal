import {
  describeLocalInput,
  localInputType,
  parseLocalInput,
  reshapeLocalInput,
  zonedInputValue,
} from "lib/local-input";

const SP = "America/Sao_Paulo";

test("parses the four shapes and fills the missing parts", () => {
  expect(parseLocalInput("2026-12-03T10:12")).toBe("2026-12-03T10:12");
  expect(parseLocalInput("2026-12-03")).toBe("2026-12-03T00:00");
  expect(parseLocalInput("2026-12")).toBe("2026-12-01T00:00");
  expect(parseLocalInput("2019")).toBe("2019-01-01T00:00");
});

test("refuses what does not exist on a calendar", () => {
  expect(parseLocalInput("2026-02-29")).toBeNull();
  expect(parseLocalInput("2024-02-29")).toBe("2024-02-29T00:00");
  expect(parseLocalInput("2026-00")).toBeNull();
  expect(parseLocalInput("2026-12-03T24:00")).toBeNull();
  expect(parseLocalInput(" 2026")).toBeNull();
});

test("shows a moment's date in the shape of its precision", () => {
  const at = new Date("2026-12-03T13:12:00Z");
  expect(zonedInputValue(at, SP, "minute")).toBe("2026-12-03T10:12");
  expect(zonedInputValue(at, SP, "day")).toBe("2026-12-03");
  expect(zonedInputValue(at, SP, "month")).toBe("2026-12");
  expect(zonedInputValue(at, SP, "year")).toBe("2026");
});

test("keeps the chosen date when the precision changes", () => {
  expect(reshapeLocalInput("2026-12-03T10:12", "month")).toBe("2026-12");
  expect(reshapeLocalInput("2026-12", "minute")).toBe("2026-12-01T00:00");
  expect(reshapeLocalInput("", "day")).toBe("");
  expect(localInputType("minute")).toBe("datetime-local");
  expect(localInputType("year")).toBe("number");
});

test("describes the chosen date for the chip", () => {
  expect(describeLocalInput("2026-12-03T10:12", "minute", 2026)).toBe(
    "3 de dezembro, 10:12",
  );
  expect(describeLocalInput("2025-12-01", "day", 2026)).toBe(
    "1º de dezembro de 2025",
  );
  expect(describeLocalInput("2026-11", "month", 2026)).toBe("novembro de 2026");
  expect(describeLocalInput("2019", "year", 2026)).toBe("2019");
  expect(describeLocalInput("", "minute", 2026)).toBe("Agora");
});
