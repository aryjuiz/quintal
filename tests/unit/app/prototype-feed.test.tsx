import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { useSearchParams } from "next/navigation";
import FeedPrototype from "app/prototipos/feed/page";
import { ShelfArrival } from "components/shell/ShelfArrival";
import { ShelfRail } from "components/shell/ShelfRail";
import type { ShelfDisc } from "models/shelf";

// As server actions do campo de escrever tocam o banco; aqui só importa a tela.
jest.mock("app/(app)/diario/actions", () => ({
  createMomentAction: jest.fn(),
  updateMomentAction: jest.fn(),
}));

// Guardar volta para a página com ?salvo=1; cada teste diz o endereço.
jest.mock("next/navigation", () => ({
  ...jest.requireActual("next/navigation"),
  useSearchParams: jest.fn(),
}));

const searchParams = jest.mocked(useSearchParams);
const visit = (query: string) =>
  searchParams.mockReturnValue(
    new URLSearchParams(query) as ReturnType<typeof useSearchParams>,
  );

beforeEach(() => visit(""));

async function renderPage(params: Record<string, string> = {}) {
  const page = await FeedPrototype({ searchParams: Promise.resolve(params) });
  return renderToString(page);
}

/** O "Tudo" do filtro também é página atual; aqui só contam menu e barra. */
const PATH_TUDO = "/prototipos/feed";

type Anchor = { href: string; current: boolean; text: string };

/** Os links do filtro "Mostrar", com destino, aria-current e texto. */
function filters(html: string): Anchor[] {
  const nav = /<nav[^>]*aria-label="Mostrar"[^>]*>([\s\S]*?)<\/nav>/.exec(html);
  if (!nav) return [];
  return [...nav[1].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(
    ([, attrs, text]) => ({
      href: /href="([^"]*)"/.exec(attrs)?.[1] ?? "",
      current: /aria-current="page"/.test(attrs),
      text: text.replace(/<[^>]+>/g, ""),
    }),
  );
}

describe("the feed prototype", () => {
  test("shows the six entries over two days, each day marked in the margin", async () => {
    const html = await renderPage();
    expect(html.match(/<article/g)).toHaveLength(6);
    // O DayMark é o único <time> com só a data (as horas levam o instante).
    expect(html.match(/<time[^>]*datetime="\d{4}-\d{2}-\d{2}"/gi)).toEqual([
      expect.stringContaining('="2026-12-04"'),
      expect.stringContaining('="2026-12-03"'),
    ]);
    expect(html).toContain("Você está em dia.");
  });

  test("carries the six kinds of entry from the approved draft", async () => {
    const html = await renderPage();
    for (const piece of [
      "Torto Arado",
      "Lia Moreira",
      "Quinta. Eu levo o lenço.",
      "Clube da Esquina",
      "Cineclube da quinta",
      "Lençóis Maranhenses",
      "e mais 4 fotos",
      "Ideia",
    ]) {
      expect(html).toContain(piece);
    }
  });

  test("filters with Tudo current, then Só meu, Amigos and Grupos", async () => {
    const links = filters(await renderPage());
    expect(links.map((a) => a.text)).toEqual([
      "Tudo",
      "Só meu",
      "Amigos",
      "Grupos",
    ]);
    expect(links.filter((a) => a.current).map((a) => a.text)).toEqual(["Tudo"]);
  });

  test("a filter keeps only its entries and becomes the current one", async () => {
    const friends = await renderPage({ mostrar: "amigos" });
    expect(friends.match(/<article/g)).toHaveLength(1);
    expect(friends).toContain("Lia Moreira");
    expect(
      filters(friends)
        .filter((a) => a.current)
        .map((a) => a.text),
    ).toEqual(["Amigos"]);

    const mine = await renderPage({ mostrar: "meu" });
    expect(mine.match(/<article/g)).toHaveLength(4);
    expect(mine).not.toContain("Lia Moreira");
    expect(mine).not.toContain("Cineclube da quinta");
  });

  test("sits in the shell with Início current and the shelf on the side", async () => {
    const html = await renderPage();
    const current = [...html.matchAll(/<a\b([^>]*aria-current="page"[^>]*)>/g)]
      .map(([, attrs]) => /href="([^"]*)"/.exec(attrs)?.[1])
      .filter((href) => href !== PATH_TUDO);
    expect(current).toEqual(["/diario", "/diario"]);
    expect(html).toContain("Entrou na estante");
    expect(html.replace(/<[^>]+>/g, "")).toContain(
      "Clube da Esquina entrou na Discoteca.",
    );
  });
});

const disc = (n: number, addedAt: Date, title = `Disco ${n}`): ShelfDisc => ({
  momentId: `0000000${n}-1111-4111-8111-111111111111`,
  title,
  artist: "Artista",
  artworkUrl: `https://is1-ssl.mzstatic.com/image/thumb/capa-${n}/400x400bb.jpg`,
  addedAt,
});

const longAgo = new Date("2026-11-01T12:00:00.000Z");

describe("ShelfRail", () => {
  const rail = (discs: ShelfDisc[]) =>
    renderToString(createElement(ShelfRail, { discs }));

  test("puts the newest disc first, on the left of the shelf", () => {
    const html = rail([
      disc(1, new Date("2026-12-04T22:00:00.000Z"), "O mais novo"),
      disc(2, new Date("2026-12-03T22:00:00.000Z"), "O do meio"),
      disc(3, longAgo, "O mais antigo"),
    ]);
    const alts = [...html.matchAll(/alt="Capa de ([^"]*)"/g)].map(
      ([, title]) => title,
    );
    expect(alts).toEqual(["O mais novo", "O do meio", "O mais antigo"]);
  });

  test("after saving, the cover that just came in arrives with a spring", () => {
    visit("salvo=1");
    const html = rail([
      disc(1, new Date(), "Acabou Chorare"),
      disc(2, longAgo),
    ]);
    expect(html).toContain("data-arriving");
    expect(html).toContain("translateX(-24px)");
    expect(html.indexOf("data-arriving")).toBeLessThan(
      html.indexOf("Capa de Acabou Chorare"),
    );
  });

  test("a save that brought no new disc leaves the shelf still", () => {
    visit("salvo=1");
    const html = rail([disc(1, longAgo), disc(2, longAgo)]);
    expect(html).not.toContain("data-arriving");
    expect(html).not.toContain("translateX(-24px)");
  });

  test("any other visit renders the shelf still", () => {
    const html = rail([disc(1, new Date()), disc(2, longAgo)]);
    expect(html).not.toContain("data-arriving");
    expect(html).not.toContain("opacity:0");
  });
});

describe("ShelfArrival", () => {
  const arrival = (coverId: string | null, reduced: boolean) =>
    renderToString(
      <ShelfArrival coverId={coverId} reduced={reduced}>
        capa-de-teste
      </ShelfArrival>,
    );

  test("slides the cover in from the left and fades it up", () => {
    visit("salvo=1");
    const html = arrival("capa-1", false);
    expect(html).toContain("capa-de-teste");
    expect(html).toContain("data-arriving");
    expect(html).toContain("translateX(-24px)");
    expect(html).toContain("opacity:0");
  });

  test("with reduced motion, applies no initial state: the cover is just there", () => {
    visit("salvo=1");
    const html = arrival("capa-1", true);
    expect(html).toContain("capa-de-teste");
    expect(html).not.toContain("data-arriving");
    expect(html).not.toContain("translateX(-24px)");
    expect(html).not.toContain("opacity:0");
  });

  test("without a cover, renders nothing", () => {
    visit("salvo=1");
    expect(arrival(null, false)).toBe("");
  });
});
