import { readFileSync } from "node:fs";
import { join } from "node:path";

// Em 320 px a mesa tem cerca de 232 px: três colunas de ~69 px. Um disco de
// 92 px fixos passava da coluna e cobria a capa ao lado. O objeto mira a
// altura da mesa (128 px, 92 px no celular), mas nunca passa da largura da
// coluna; a altura vem da proporção verdadeira e todos se apoiam embaixo.

const CSS = readFileSync(
  join(
    __dirname,
    "..",
    "..",
    "..",
    "components",
    "profile",
    "agora.module.css",
  ),
  "utf8",
);

/** Todas as declarações de um seletor exato, inclusive dentro de @media. */
function blocks(selector: string): string[] {
  const escaped = selector.replace(/\./g, "\\.");
  const pattern = new RegExp(`(?:^|[\\s}])${escaped}\\s*\\{([^}]*)\\}`, "g");
  return [...CSS.matchAll(pattern)].map((match) => match[1]);
}

test("objects never get a fixed height: it follows their true proportion", () => {
  for (const body of [...blocks(".objeto"), ...blocks(".objeto.quadrado")]) {
    expect(body).not.toMatch(/(?:^|[\s;])height:\s*\d/);
  }
});

test("books and films aim at the table height but cap at the column width", () => {
  const [base] = blocks(".objeto");
  expect(base).toMatch(
    /width:\s*min\(100%,\s*calc\(var\(--alto\) \* 2 \/ 3\)\)/,
  );
  expect(base).toMatch(/aspect-ratio:\s*2 \/ 3/);
});

test("the disc is square and caps at the column width too", () => {
  const [disco] = blocks(".objeto.quadrado");
  expect(disco).toMatch(/width:\s*min\(100%,\s*var\(--alto\)\)/);
  expect(disco).toMatch(/aspect-ratio:\s*1\b/);
});

test("the table is 128 px tall, 92 px on phones, and objects stand on its bottom", () => {
  const alturas = [...CSS.matchAll(/--alto:\s*(\d+)px/g)].map((m) => m[1]);
  expect(alturas).toEqual(["128", "92"]);
  const [link] = blocks(".link");
  expect(link).toMatch(/grid-template-rows:\s*var\(--alto\) auto/);
  expect(link).toMatch(/align-items:\s*end/);
});
