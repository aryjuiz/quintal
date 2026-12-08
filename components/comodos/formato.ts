// Funções puras dos Cômodos: endereços de capa e pôster, nota e datas.
// Sem rede e sem estado: o que entra decide o que sai.

/** Capa de disco da iTunes Search API no tamanho pedido (60 a 1200 px). */
export function itunesArtworkUrl(url: string, size: number): string {
  const parsed = new URL(url);
  if (
    parsed.protocol !== "https:" ||
    !parsed.hostname.endsWith(".mzstatic.com")
  ) {
    throw new Error("Capa precisa vir do mzstatic.com por https");
  }
  const side = Math.min(1200, Math.max(60, Math.round(size)));
  return url.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/, `/${side}x${side}bb.$1`);
}

// O Wikimedia só serve miniaturas nestes degraus; fora deles, recusa ou demora.
const COMMONS_STEPS = [250, 330, 500, 960, 1280] as const;
const FILE_PATH = /^[0-9a-f]\/[0-9a-f]{2}\/[^/]+$/;

// Nome do arquivo sempre codificado (acentos, parênteses): a URL vai para
// cabeçalhos de preload, que só aceitam ASCII.
const encodeFileName = (name: string) =>
  encodeURIComponent(name).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );

/** Miniatura de um arquivo do Wikimedia Commons ("a/ab/Arquivo.jpg"). */
export function commonsThumbUrl(path: string, width: number): string {
  if (!FILE_PATH.test(path))
    throw new Error(`Caminho do Commons inválido: ${path}`);
  const step = COMMONS_STEPS.find((value) => value >= width) ?? 1280;
  const [a, ab, name] = path.split("/");
  const file = encodeFileName(name);
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${a}/${ab}/${file}/${step}px-${file}`;
}

/** Arquivo local da Wikipédia em português (pôsteres, sem miniatura). */
export function wikipediaPtFileUrl(path: string): string {
  if (!FILE_PATH.test(path))
    throw new Error(`Caminho da Wikipédia inválido: ${path}`);
  const [a, ab, name] = path.split("/");
  return `https://upload.wikimedia.org/wikipedia/pt/${a}/${ab}/${encodeFileName(name)}`;
}

function assertRating(rating: number) {
  if (rating < 0.5 || rating > 5 || (rating * 2) % 1 !== 0) {
    throw new Error(`Nota fora de 0,5 a 5 em passos de meio: ${rating}`);
  }
}

/** "4,5 de 5", para leitores de tela e para o verso da fita. */
export function formatRating(rating: number): string {
  assertRating(rating);
  return `${String(rating).replace(".", ",")} de 5`;
}

/** "★★★★½": desenho da nota (o texto acessível vem de formatRating). */
export function starsText(rating: number): string {
  assertRating(rating);
  return "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
}

export type When = {
  /** AAAA-MM-DD; com precisão de mês ou ano, o resto é ignorado. */
  date: string;
  precision: "day" | "month" | "year";
};

const TIME_ZONE = "America/Sao_Paulo";

function toDate({ date }: When): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new Error(`Data malformada: ${date}`);
  // Meio-dia em São Paulo: nenhum fuso empurra o dia para trás ou para frente.
  return new Date(`${date}T12:00:00-03:00`);
}

const LONG: Record<When["precision"], Intl.DateTimeFormatOptions> = {
  day: { day: "numeric", month: "long", year: "numeric" },
  month: { month: "long", year: "numeric" },
  year: { year: "numeric" },
};

/** "2 de dezembro de 2026", "novembro de 2026" ou "2019". */
export function formatWhen(when: When): string {
  return new Intl.DateTimeFormat("pt-BR", {
    ...LONG[when.precision],
    timeZone: TIME_ZONE,
  }).format(toDate(when));
}

/** "dez 2026" ou "2019": cabe na legenda escrita à mão. */
export function shortWhen(when: When): string {
  const date = toDate(when);
  const year = new Intl.DateTimeFormat("pt-BR", {
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
  if (when.precision === "year") return year;
  const month = new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    timeZone: TIME_ZONE,
  })
    .format(date)
    .replace(".", "");
  return `${month} ${year}`;
}

/**
 * Quanto a corda do Varal desce (em px) no ponto da foto `index` de `count`:
 * uma parábola, zero nas pontas e `sag` no meio.
 */
export function ropeDrop(index: number, count: number, sag: number): number {
  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new Error(`Foto ${index} fora de uma corda com ${count}`);
  }
  const t = (index + 0.5) / count;
  return Math.round(4 * sag * t * (1 - t));
}
