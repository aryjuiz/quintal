import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

// A identidade do caderno não liga metadados com ponto do meio ("Artista ·
// Álbum"). Os componentes são onde a interface escreve texto; o <title> das
// páginas fica fora (é o nome da aba, não metadado).

const ROOT = join(__dirname, "..", "..", "..");

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) return sources(path);
    return /\.tsx?$/.test(item.name) ? [path] : [];
  });
}

test("no component joins metadata with a middle dot", () => {
  const offenders = sources(join(ROOT, "components"))
    .filter((path) => readFileSync(path, "utf8").includes("·"))
    .map((path) => relative(ROOT, path));
  expect(offenders).toEqual([]);
});
