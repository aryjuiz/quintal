import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { AudienceBadge } from "components/badge/AudienceBadge";
import { AudienceConfirm } from "components/audience/AudienceConfirm";
import {
  AudienceOptions,
  AudiencePicker,
} from "components/audience/AudiencePicker";

const members = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Bia", username: "bia" },
];

test("the pill shows the current audience with its icon", () => {
  const html = renderToString(
    createElement(AudiencePicker, { saved: "private", members }),
  );
  expect(html).toContain("Só eu");
  expect(html).toContain("<svg");
  expect(html).toContain('name="audience"');
  expect(html).toContain('value="private"');
  expect(html).not.toContain('role="listbox"');
});

test("an edited moment starts on its saved audience", () => {
  const html = renderToString(
    createElement(AudiencePicker, { saved: "circle", members }),
  );
  expect(html).toContain("Círculo");
  expect(html).toContain('value="circle"');
});

test("the open list has three icon rows, the sentence and a live region", () => {
  const html = renderToString(
    createElement(AudienceOptions, {
      value: "circle",
      active: "circle",
      members,
      onChoose: () => {},
    }),
  );
  expect(html).toContain('role="listbox"');
  expect(html).toContain('aria-label="Quem pode ler?"');
  expect(html.match(/role="option"/g)).toHaveLength(3);
  // um ícone por plateia e a marca de escolhida
  expect(html.match(/<svg/g)).toHaveLength(4);
  for (const text of ["Só eu", "Círculo", "Público"]) {
    expect(html).toContain(text);
  }
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain('aria-live="polite"');
  expect(html).toContain("Seu círculo vai ler: Bia.");
});

test("the confirm dialog names the readers and offers Dividir and Voltar", () => {
  const circle = renderToString(
    createElement(AudienceConfirm, {
      audience: "circle",
      members,
      onConfirm: () => {},
      onCancel: () => {},
    }),
  );
  expect(circle).toContain('role="dialog"');
  expect(circle).toContain("Seu círculo vai ler: Bia.");
  expect(circle).toContain("Bia");
  expect(circle).toContain("Dividir");
  expect(circle).toContain("Voltar");

  const everyone = renderToString(
    createElement(AudienceConfirm, {
      audience: "quintal",
      members,
      onConfirm: () => {},
      onCancel: () => {},
    }),
  );
  expect(everyone).toContain("Todo mundo com conta no Quintal");
});

test("the badge shows the real audience with its icon", () => {
  for (const [audience, text] of [
    ["private", "Só eu"],
    ["circle", "Círculo"],
    ["quintal", "Público"],
  ] as const) {
    const html = renderToString(createElement(AudienceBadge, { audience }));
    expect(html).toContain(text);
    expect(html).toContain("<svg");
  }
  expect(renderToString(createElement(AudienceBadge))).toContain("Só eu");
});
