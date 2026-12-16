import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { ShelfObject } from "components/comodos/tipos";
import { Perfil } from "components/profile/Perfil";
import type { EstiloDiario } from "lib/diario";
import type { AgoraItem } from "models/agora";

const PESSOA = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Ana Lima",
  username: "ana_lima",
  diaryTitle: "Cadernos de Ana",
  bio: "Leio devagar.",
};

const ESTILO: EstiloDiario = { cor: "ameixa", capa: "pauta", letra: "livro" };

const obra = (title: string, by: string | null, coverUrl: string | null) =>
  ({ id: title, title, by, coverUrl }) satisfies ShelfObject;

const AGORA: AgoraItem[] = [
  {
    comodo: "disco",
    verbo: "Ouvindo",
    item: obra(
      "Clube da Esquina",
      "Milton Nascimento",
      "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
    ),
  },
  {
    comodo: "livro",
    verbo: "Lendo",
    item: obra("Torto Arado", "Itamar Vieira Junior", null),
  },
  {
    comodo: "filme",
    verbo: "Vi por último",
    item: obra("Central", null, null),
  },
];

const render = (
  props: Partial<Parameters<typeof Perfil>[0]> = {},
  ...children: string[]
) =>
  renderToString(
    createElement(
      Perfil,
      {
        pessoa: PESSOA,
        estilo: ESTILO,
        agora: AGORA,
        editar: true,
        ...props,
      },
      ...children,
    ),
  );

/** O texto sem as marcas, como um leitor de tela lê. */
const text = (html: string) => html.replace(/<[^>]+>/g, "");

test("the cover carries the diary pattern and a label with the diary title", () => {
  const html = render();
  expect(html).toMatch(/data-capa="pauta"/);
  expect(html).toMatch(/<p[^>]*>Cadernos de Ana<\/p>/);
});

test("without a diary title, the label says Meu diário", () => {
  const html = render({ pessoa: { ...PESSOA, diaryTitle: null } });
  expect(html).toMatch(/<p[^>]*>Meu diário<\/p>/);
});

test("the person's own ink and letter reach the sheet", () => {
  const html = render();
  // Ameixa no claro: a tinta escolhida, não o café.
  expect(html).toContain("--cafe:light-dark(#6e3a62");
  expect(html).toContain("--font-escrita:");
});

test("the name is the h1, with the @ under it", () => {
  const html = render();
  expect(html).toMatch(/<h1[^>]*>Ana Lima<\/h1>/);
  expect(text(html)).toContain("@ana_lima");
});

test("before choosing an @, no stray at sign shows up", () => {
  const html = render({ pessoa: { ...PESSOA, username: null } });
  expect(text(html)).not.toContain("@");
});

test("agora is an h2 and each object links to its room with the work's name", () => {
  const html = render();
  expect(html).toMatch(/<h2[^>]*>agora<\/h2>/);
  const links = html.match(/<a\b[^>]*href="\/comodos\/[^"]+"[^>]*>.*?<\/a>/g);
  expect(links).toHaveLength(3);
  const [disco, livro, filme] = links ?? ["", "", ""];
  expect(disco).toContain('href="/comodos/discoteca"');
  expect(text(disco)).toContain("Ouvindo");
  expect(text(disco)).toContain("Clube da Esquina");
  expect(text(disco)).toContain("Milton Nascimento");
  expect(livro).toContain('href="/comodos/biblioteca"');
  expect(text(livro)).toContain("Torto Arado");
  expect(filme).toContain('href="/comodos/locadora"');
  expect(text(filme)).toContain("Vi por último");
  expect(text(filme)).toContain("Central");
  // A capa real passa pelo next/image; a imagem é decorativa, o nome está ao lado.
  expect(disco).toMatch(/<img[^>]*alt=""[^>]*src="\/_next\/image\?url=/);
});

test("without agora, neither the heading nor the list exists", () => {
  const html = render({ agora: [] });
  expect(html).not.toMatch(/>agora</);
  expect(html).not.toContain("<ul");
  expect(html).not.toContain("/comodos/");
});

test("with a bio, it shows; without one, no empty paragraph", () => {
  expect(text(render())).toContain("Leio devagar.");
  const html = render({ pessoa: { ...PESSOA, bio: null } });
  expect(html).not.toMatch(/<p[^>]*><\/p>/);
});

test("the owner gets an Editar perfil link to the form, and no dead buttons", () => {
  const html = render();
  expect(html).toMatch(/<a[^>]*href="#editar"[^>]*>.*Editar perfil<\/a>/);
  expect(html).not.toContain("<button");
  expect(html).not.toContain("Trocar capa");
  expect(html).not.toContain("Trocar foto");
});

test("a visitor's view has no edit link", () => {
  const html = render({ editar: false });
  expect(html).not.toContain("Editar perfil");
  expect(html).not.toContain("#editar");
});

test("what follows on the page stays on the same sheet", () => {
  const html = render({}, "Resto da folha");
  expect(html).toContain("Resto da folha");
});
