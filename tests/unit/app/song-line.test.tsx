import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { SongLine } from "components/moment/SongLine";

const song = {
  provider: "manual" as const,
  providerId: null,
  title: "Trem das Cores",
  artist: "Caetano Veloso",
  album: null,
  artworkUrl: null,
  url: null,
};

test("shows the title and the artist, named for screen readers", () => {
  const html = renderToString(createElement(SongLine, { song }));
  expect(html).toContain("Música:");
  expect(html).toContain("Trem das Cores — Caetano Veloso");
});

test("the text goes as text: markup in a title is escaped", () => {
  const html = renderToString(
    createElement(SongLine, {
      song: { ...song, title: "<img src=x onerror=alert(1)>" },
    }),
  );
  expect(html).not.toContain("<img src=x");
  expect(html).toContain("&lt;img src=x");
});
