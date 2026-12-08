import {
  fetchProviderJson,
  providerFailure,
  text,
} from "infra/providers/fetch-json";
import type { CatalogEntry } from "lib/taste";

type Doc = {
  key?: unknown;
  title?: unknown;
  author_name?: unknown;
  first_publish_year?: unknown;
  cover_i?: unknown;
};

/** Um texto aparado em NFC (o Open Library às vezes manda acentos decompostos). */
const clean = (value: unknown): string | null =>
  text(value)?.normalize("NFC").trim() ?? null;

const WORK_KEY = /^\/works\/(OL\d{1,12}W)$/;
const TITLE_MAX = 300;

/**
 * Busca obras no Open Library (sem chave), até 8. Só obras (`/works/…`): uma
 * edição solta fica de fora. A capa vai pelo id (`covers.openlibrary.org`,
 * que redireciona para o archive.org); obra sem capa fica com null.
 */
export async function searchOpenLibrary(
  term: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CatalogEntry[]> {
  const url = new URL("https://openlibrary.org/search.json");
  url.search = new URLSearchParams({
    q: term,
    fields: "key,title,author_name,first_publish_year,cover_i",
    limit: "8",
  }).toString();
  const body = (await fetchProviderJson("openlibrary", url, fetchImpl)) as {
    docs?: unknown;
  } | null;
  if (!Array.isArray(body?.docs)) throw providerFailure("openlibrary", "shape");

  return (body.docs as Doc[]).flatMap((doc) => {
    const key = typeof doc.key === "string" ? WORK_KEY.exec(doc.key) : null;
    const title = clean(doc.title);
    if (key === null || title === null || title.length > TITLE_MAX) return [];
    const authors = Array.isArray(doc.author_name)
      ? doc.author_name.flatMap((name) => clean(name) ?? [])
      : [];
    const coverId =
      typeof doc.cover_i === "number" && Number.isInteger(doc.cover_i)
        ? doc.cover_i
        : null;
    const year =
      typeof doc.first_publish_year === "number" &&
      Number.isInteger(doc.first_publish_year) &&
      doc.first_publish_year >= 1 &&
      doc.first_publish_year <= 2100
        ? doc.first_publish_year
        : null;
    const creator = authors.join(", ").slice(0, TITLE_MAX);
    return [
      {
        kind: "book" as const,
        provider: "openlibrary" as const,
        externalId: key[1],
        title,
        creator: creator === "" ? null : creator,
        year,
        coverUrl:
          coverId === null || coverId <= 0
            ? null
            : `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`,
        snapshot: { authors, coverId },
      },
    ];
  });
}
