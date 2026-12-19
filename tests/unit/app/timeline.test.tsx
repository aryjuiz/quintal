import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Timeline } from "components/diary/Timeline";
import type { Audience } from "lib/audience";
import type { Moment } from "models/moment-data";

// O menu depende de server actions (banco); aqui só importa onde ele entra.
jest.mock("components/moment/MomentMenu", () => ({
  MomentMenu: ({ id }: { id: string }) => `menu-${id}`,
}));

function moment(id: string, occurredAt: string): Moment {
  return {
    id,
    authorId: "22222222-2222-4222-8222-222222222222",
    author: {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Ana",
      username: "ana",
    },
    kind: "thought",
    body: `Texto ${id}`,
    occurredAt: new Date(occurredAt),
    occurredTz: "America/Sao_Paulo",
    occurredPrecision: "minute",
    song: null,
    taste: null,
    place: null,
    media: [],
    createdAt: new Date(occurredAt),
    updatedAt: new Date(occurredAt),
  };
}

const moments = [
  moment("a", "2026-12-04T15:00:00.000Z"),
  moment("b", "2026-12-03T15:00:00.000Z"),
];

const audiences = new Map<string, Audience>([
  ["a", "circle"],
  ["b", "private"],
]);

const render = (props: { ended?: boolean } = {}) =>
  renderToString(
    createElement(Timeline, {
      moments,
      todayKey: "2026-12-04",
      audiences,
      ...props,
    }),
  );

test("each day gets a day mark and each moment an article", () => {
  const html = render();
  expect(html.toLowerCase()).toContain('datetime="2026-12-04"');
  expect(html.toLowerCase()).toContain('datetime="2026-12-03"');
  expect(html.match(/<article/g)).toHaveLength(2);
  expect(html.match(/<section/g)).toHaveLength(2);
});

test("no all-caps HOJE and no visible heading; the day name is the section label", () => {
  const html = render();
  expect(html).not.toContain("HOJE");
  expect(html).not.toMatch(/<h2/);
  expect(html).toMatch(/<section[^>]*aria-label="Hoje/);
  expect(html).toMatch(/<section[^>]*aria-label="Ontem/);
});

test("own moments carry their menu", () => {
  const html = render();
  expect(html).toContain("menu-a");
  expect(html).toContain("menu-b");
});

test("the end of the list says you are up to date", () => {
  expect(render({ ended: true })).toContain("Você está em dia.");
  expect(render()).not.toContain("Você está em dia.");
});

test("each moment shows its real audience; an unknown one shows no label", () => {
  const html = render();
  expect(html).toContain("Círculo");
  expect(html).toContain("Só eu");
  const unknown = renderToString(
    createElement(Timeline, {
      moments,
      todayKey: "2026-12-04",
      audiences: new Map<string, Audience>(),
    }),
  );
  expect(unknown).not.toContain("Só eu");
  expect(unknown).not.toContain("Círculo");
});
