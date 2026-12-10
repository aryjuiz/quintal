import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Wordmark } from "components/brand/Wordmark";
import { BottomNav } from "components/nav/BottomNav";
import { ThemePicker } from "components/profile/ThemePicker";
import { AppShell } from "components/shell/AppShell";
import { SideMenu } from "components/shell/SideMenu";
import { navPlaceFor } from "lib/nav";

// A action do modo grava cookie; aqui só importa o que o seletor mostra.
jest.mock("app/(app)/eu/actions", () => ({ setThemeAction: jest.fn() }));

const person = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Ana Lima",
  diaryTitle: "Um caderno de coisas boas",
};

type Anchor = { href: string; current: boolean; label: string | null };

/** Os links do HTML, com destino, aria-current e aria-label. */
function anchors(html: string): Anchor[] {
  return [...html.matchAll(/<a\b([^>]*)>/g)].map(([, attrs]) => ({
    href: /href="([^"]*)"/.exec(attrs)?.[1] ?? "",
    current: /aria-current="page"/.test(attrs),
    label: /aria-label="([^"]*)"/.exec(attrs)?.[1] ?? null,
  }));
}

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ");

describe("SideMenu", () => {
  const html = renderToString(
    createElement(SideMenu, { current: "inicio", person }),
  );
  const links = anchors(html);
  const link = (href: string) => links.find((a) => a.href === href);

  test("marks Início as the current page and links the other places", () => {
    expect(link("/diario")).toMatchObject({ current: true, label: "Início" });
    expect(link("/busca")).toMatchObject({ current: false, label: "Explorar" });
    expect(link("/circulo")).toMatchObject({
      current: false,
      label: "Círculo",
    });
    expect(links.filter((a) => a.current)).toHaveLength(1);
  });

  test("lists the four Cômodos with their own routes", () => {
    expect(link("/comodos/biblioteca")?.label).toBe("Biblioteca");
    expect(link("/comodos/locadora")?.label).toBe("Locadora");
    expect(link("/comodos/discoteca")?.label).toBe("Discoteca");
    expect(link("/comodos/varal")?.label).toBe("Varal");
    expect(textOf(html)).toContain("Seus cômodos");
  });

  test("has no friends or groups yet, and a button to write", () => {
    expect(textOf(html)).not.toMatch(/Amigos|Grupos/);
    expect(link("/diario/novo")?.label).toBe("Escrever");
    expect(textOf(html)).toContain("Escrever");
  });

  test("ends with the person, linking to /eu", () => {
    expect(link("/eu")).toBeDefined();
    expect(textOf(html)).toContain("Ana Lima");
    expect(textOf(html)).toContain("Um caderno de coisas boas");
  });

  test("marks a Cômodo or /eu when that is where the person is", () => {
    const inRoom = anchors(
      renderToString(createElement(SideMenu, { current: "disco", person })),
    );
    expect(inRoom.filter((a) => a.current).map((a) => a.href)).toEqual([
      "/comodos/discoteca",
    ]);
    const inProfile = anchors(
      renderToString(createElement(SideMenu, { current: "eu", person })),
    );
    expect(inProfile.filter((a) => a.current).map((a) => a.href)).toEqual([
      "/eu",
    ]);
  });
});

describe("BottomNav", () => {
  const html = renderToString(createElement(BottomNav, { current: "inicio" }));
  const links = anchors(html);

  test("has Início, Explorar, Escrever, Cômodos and Eu, and no Busca", () => {
    expect(links.map((a) => a.href)).toEqual([
      "/diario",
      "/busca",
      "/diario/novo",
      "/comodos/discoteca",
      "/eu",
    ]);
    const text = textOf(html);
    for (const label of ["Início", "Explorar", "Cômodos", "Eu"]) {
      expect(text).toContain(label);
    }
    expect(text).not.toContain("Busca");
  });

  test("names the write button and marks the current place", () => {
    expect(links[2].label).toBe("Escrever");
    expect(links.filter((a) => a.current).map((a) => a.href)).toEqual([
      "/diario",
    ]);
  });

  test("any Cômodo marks Cômodos", () => {
    const inRoom = anchors(
      renderToString(createElement(BottomNav, { current: "livro" })),
    );
    expect(inRoom.filter((a) => a.current).map((a) => a.href)).toEqual([
      "/comodos/discoteca",
    ]);
  });
});

describe("AppShell", () => {
  const html = renderToString(
    <AppShell current="explorar" person={person} rail={<p>estante-de-teste</p>}>
      <main>folha-de-teste</main>
    </AppShell>,
  );

  test("puts the menu, the sheet and the shelf rail side by side", () => {
    const menu = html.indexOf('aria-label="Menu"');
    const sheet = html.indexOf("folha-de-teste");
    const rail = html.indexOf("estante-de-teste");
    expect(menu).toBeGreaterThan(-1);
    expect(menu).toBeLessThan(sheet);
    expect(sheet).toBeLessThan(rail);
  });

  test("shares the current place between the menu and the bottom bar", () => {
    const current = anchors(html).filter((a) => a.current);
    expect(current.map((a) => a.href)).toEqual(["/busca", "/busca"]);
  });
});

describe("navPlaceFor", () => {
  test.each([
    ["/diario", "inicio"],
    ["/diario/0000/editar", "inicio"],
    ["/diario/novo", "escrever"],
    ["/busca", "explorar"],
    ["/eu", "eu"],
    ["/circulo", "eu"],
    ["/comodos/biblioteca", "livro"],
    ["/comodos/locadora", "filme"],
    ["/comodos/discoteca", "disco"],
    ["/comodos/varal", "foto"],
    ["/comodos/porao", null],
    ["/conta", null],
  ])("%s is %s", (pathname, place) => {
    expect(navPlaceFor(pathname)).toBe(place);
  });
});

test("ThemePicker offers Claro, Escuro and Automático", () => {
  const text = textOf(
    renderToString(createElement(ThemePicker, { current: "system" })),
  );
  for (const label of ["Claro", "Escuro", "Automático"]) {
    expect(text).toContain(label);
  }
  expect(text).not.toMatch(/Café|Vinho/);
});

test("Wordmark is one mark, the cup, with no mode classes", () => {
  const html = renderToString(createElement(Wordmark));
  expect(html).toContain('aria-label="Quintal"');
  expect(html.match(/<svg/g)).toHaveLength(1);
  expect(html).not.toMatch(/class="[^"]*\b(cafe|vinho)\b/);
});
