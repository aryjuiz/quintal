import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { DayMark } from "components/notebook/DayMark";
import { Notebook } from "components/notebook/Notebook";

test("the day mark shows the number and weekday in a time element", () => {
  const html = renderToString(
    createElement(DayMark, { groupKey: "2026-12-04", todayKey: "2026-12-04" }),
  );
  expect(html.toLowerCase()).toContain('datetime="2026-12-04"');
  expect(html).toContain(">4<");
  expect(html).toContain("sexta, hoje");
  expect(html).not.toContain("HOJE");
});

test("the day mark is named by the full label for screen readers", () => {
  const html = renderToString(
    createElement(DayMark, { groupKey: "2026-12-03", todayKey: "2026-12-04" }),
  );
  expect(html).toContain("Ontem");
});

test("the notebook renders its children", () => {
  const html = renderToString(
    createElement(Notebook, null, createElement("p", null, "dentro")),
  );
  expect(html).toContain("dentro");
});
