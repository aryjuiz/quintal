import type { SongSnapshot } from "models/moment-data";
import {
  fetchProviderJson,
  providerFailure,
  text,
} from "infra/providers/fetch-json";

type ItunesTrack = {
  trackId?: unknown;
  trackName?: unknown;
  artistName?: unknown;
  collectionName?: unknown;
  artworkUrl100?: unknown;
  trackViewUrl?: unknown;
};

/**
 * Busca no iTunes Search (loja do Brasil, só canções, até 8). Guarda só o
 * snapshot: a prévia de áudio (`previewUrl`) fica de fora. A capa sobe de
 * 100 para 300 px.
 */
export async function searchItunes(
  term: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SongSnapshot[]> {
  const url = new URL("https://itunes.apple.com/search");
  url.search = new URLSearchParams({
    term,
    media: "music",
    entity: "song",
    country: "BR",
    limit: "8",
  }).toString();
  const body = (await fetchProviderJson("itunes", url, fetchImpl)) as {
    results?: unknown;
  } | null;
  if (!Array.isArray(body?.results)) throw providerFailure("itunes", "shape");

  return (body.results as ItunesTrack[]).flatMap((track) => {
    const title = text(track.trackName);
    const artist = text(track.artistName);
    if (title === null || artist === null) return [];
    const artwork = text(track.artworkUrl100);
    return [
      {
        provider: "itunes" as const,
        providerId:
          typeof track.trackId === "number" || typeof track.trackId === "string"
            ? String(track.trackId)
            : null,
        title,
        artist,
        album: text(track.collectionName),
        artworkUrl: artwork && artwork.replace("100x100bb", "300x300bb"),
        url: text(track.trackViewUrl),
      },
    ];
  });
}
