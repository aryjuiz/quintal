import type { SongSnapshot } from "models/moment-data";
import {
  fetchProviderJson,
  providerFailure,
  text,
} from "infra/providers/fetch-json";

type DeezerTrack = {
  id?: unknown;
  title?: unknown;
  link?: unknown;
  artist?: { name?: unknown } | null;
  album?: { title?: unknown; cover_medium?: unknown } | null;
};

/**
 * A reserva do iTunes. O Deezer responde erros (cota, por exemplo) com status
 * 200 e um objeto `error`: sem a lista `data`, vira ServiceError também.
 */
export async function searchDeezer(
  term: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SongSnapshot[]> {
  const url = new URL("https://api.deezer.com/search");
  url.search = new URLSearchParams({ q: term, limit: "8" }).toString();
  const body = (await fetchProviderJson("deezer", url, fetchImpl)) as {
    data?: unknown;
  } | null;
  if (!Array.isArray(body?.data)) throw providerFailure("deezer", "shape");

  return (body.data as DeezerTrack[]).flatMap((track) => {
    const title = text(track.title);
    const artist = text(track.artist?.name);
    if (title === null || artist === null) return [];
    return [
      {
        provider: "deezer" as const,
        providerId:
          typeof track.id === "number" || typeof track.id === "string"
            ? String(track.id)
            : null,
        title,
        artist,
        album: text(track.album?.title),
        artworkUrl: text(track.album?.cover_medium),
        url: text(track.link),
      },
    ];
  });
}
