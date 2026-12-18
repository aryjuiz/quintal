import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

// A identidade do caderno não usa caixa alta nem sobretítulos: a hierarquia
// vem de tamanho, peso e posição. Por ora o teste cobre os protótipos, os
// Cômodos, o composer e o perfil; as outras telas da M1 entram quando migrarem.

const ROOT = join(__dirname, "..", "..", "..");
const DIRS = [
  join(ROOT, "components", "prototipos"),
  join(ROOT, "components", "comodos"),
  join(ROOT, "components", "composer"),
  join(ROOT, "components", "profile"),
];

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) return sources(path);
    return /\.(tsx?|css)$/.test(item.name) ? [path] : [];
  });
}

const styles = (dir: string) => sources(dir).filter((p) => p.endsWith(".css"));

test("no prototype, room, composer or profile style sets uppercase or small caps", () => {
  const offenders = DIRS.flatMap(styles)
    .filter((path) => /uppercase|small-caps/.test(readFileSync(path, "utf8")))
    .map((path) => relative(ROOT, path));
  expect(offenders).toEqual([]);
});

test("prototypes use only Literata and Figtree", () => {
  const files = [
    ...sources(join(ROOT, "components", "prototipos")),
    ...sources(join(ROOT, "app", "prototipos")),
  ];
  const offenders = files
    .filter((path) =>
      /Bebas|Caveat|--font-hand|--font-marquee/.test(
        readFileSync(path, "utf8"),
      ),
    )
    .map((path) => relative(ROOT, path));
  expect(offenders).toEqual([]);
});
