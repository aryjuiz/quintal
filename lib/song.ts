import type { SongSnapshot } from "models/moment-data";

// Endereços que uma música pode guardar. Puro, para o servidor conferir o que
// chega e o seletor avisar antes de enviar um link que seria recusado.

/** Título e artista: de 1 a 200 caracteres (o álbum vai até 200). */
export const SONG_TEXT_MAX = 200;
const URL_MAX = 2048;

/** Capas: só as CDNs do iTunes e do Deezer, as mesmas do `next/image`. */
const ARTWORK_HOST_SUFFIXES = [".mzstatic.com", ".dzcdn.net"];

/** Links para ouvir: só serviços de música conhecidos. */
const LINK_HOSTS = new Set([
  "music.apple.com",
  "www.deezer.com",
  "deezer.com",
  "open.spotify.com",
  "music.youtube.com",
  "www.youtube.com",
  "youtu.be",
]);

/** Um https sem usuário, senha nem porta; senão, null. */
function plainHttps(value: unknown): URL | null {
  if (typeof value !== "string" || value.length > URL_MAX) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return null;
  }
  return url;
}

export function isSafeArtworkUrl(value: unknown): value is string {
  const url = plainHttps(value);
  return (
    url !== null &&
    ARTWORK_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix))
  );
}

export function isSafeSongUrl(value: unknown): value is string {
  const url = plainHttps(value);
  return url !== null && LINK_HOSTS.has(url.hostname);
}

const length = (text: string) => Array.from(text).length;

/**
 * A música escrita à mão no seletor. Confere o mesmo que o servidor
 * (parseSongSnapshot), para a pessoa saber o que corrigir antes de guardar.
 */
export function manualSong(input: {
  title: string;
  artist: string;
  link: string;
}): { song: SongSnapshot } | { error: string } {
  const title = input.title.trim();
  const artist = input.artist.trim();
  const link = input.link.trim();
  if (title === "") return { error: "Escreva o nome da música." };
  if (artist === "") return { error: "Escreva quem canta." };
  if (length(title) > SONG_TEXT_MAX || length(artist) > SONG_TEXT_MAX) {
    return { error: "Use até 200 caracteres no nome e em quem canta." };
  }
  if (link !== "" && !isSafeSongUrl(link)) {
    return {
      error:
        "Esse link não é de um serviço de música conhecido. Cole um do Apple Music, Deezer, Spotify ou YouTube, ou deixe em branco.",
    };
  }
  return {
    song: {
      provider: "manual",
      providerId: null,
      title,
      artist,
      album: null,
      artworkUrl: null,
      url: link === "" ? null : link,
    },
  };
}
