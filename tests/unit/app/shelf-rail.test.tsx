import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { ShelfRail } from "components/shell/ShelfRail";
import type { ShelfDisc } from "models/shelf";

const disc = (n: number, title = `Disco ${n}`): ShelfDisc => ({
  momentId: `0000000${n}-1111-4111-8111-111111111111`,
  title,
  artist: "Artista",
  artworkUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  addedAt: new Date("2026-12-05T01:14:00.000Z"),
});

const render = (discs: ShelfDisc[]) =>
  renderToString(createElement(ShelfRail, { discs }));

/** O texto sem as marcas, como um leitor de tela lê a frase. */
const text = (html: string) => html.replace(/<[^>]+>/g, "");

test("shows the four newest covers standing on the shelf and says what came in", () => {
  const html = render([
    disc(1, "Clube da Esquina"),
    disc(2),
    disc(3),
    disc(4),
    disc(5),
  ]);
  expect(html).toContain("Entrou na estante");
  expect(text(html)).toContain("Clube da Esquina entrou na Discoteca.");
  // O título na cor do cômodo, como no rascunho aprovado.
  expect(html).toMatch(
    /<strong class="[^"]*comodo[^"]*">Clube da Esquina<\/strong> entrou na Discoteca\./,
  );
  expect(html.match(/<img/g)).toHaveLength(4);
  expect(html).toContain('alt="Capa de Clube da Esquina"');
  expect(html).not.toContain("Disco 5");
  expect(html).toContain('data-shelf="prateleira"');
});

test("without discs, says what will show up and draws no empty shelf", () => {
  const html = render([]);
  expect(html).toContain("O que você ligar a um registro aparece aqui.");
  expect(html).not.toContain("<img");
  expect(html).not.toContain('data-shelf="prateleira"');
  expect(html).not.toContain("entrou na Discoteca");
});
