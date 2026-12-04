import { ServiceError, ValidationError } from "infra/errors";
import { searchDeezer } from "infra/music/deezer";
import { searchItunes } from "infra/music/itunes";
import { isSafeArtworkUrl, isSafeSongUrl, SONG_TEXT_MAX } from "lib/song";
import type { SongSnapshot } from "models/moment-data";
import { consumeRateLimit } from "models/rate-limit";
import type { Viewer } from "models/session";

const PROVIDERS: readonly string[] = ["itunes", "deezer", "manual"];
const TERM_MAX = 100;
const PROVIDER_ID_MAX = 100;
const SEARCH_LIMIT = { windowSeconds: 60, max: 30 };

const UNAVAILABLE =
  "A busca de músicas está indisponível agora. Você pode escrever o nome da música à mão.";

const invalidSong = () => new ValidationError({ message: "Música inválida." });

/** Um texto aparado com 1 a `max` caracteres; senão, Música inválida. */
function songText(value: unknown, max: number): string {
  if (typeof value !== "string") throw invalidSong();
  const trimmed = value.trim();
  const length = Array.from(trimmed).length;
  if (length === 0 || length > max) throw invalidSong();
  return trimmed;
}

/** Ausente, null ou vazio viram null; o resto segue as regras de `songText`. */
function optionalText(value: unknown, max: number): string | null {
  if (value === undefined || value === null || value === "") return null;
  return songText(value, max);
}

function optionalUrl(
  value: unknown,
  isSafe: (value: unknown) => value is string,
): string | null {
  if (value === undefined || value === null) return null;
  if (!isSafe(value)) throw invalidSong();
  return value;
}

/**
 * Confere a música que chega de fora (o formulário, um provedor). Só guarda
 * as sete chaves do snapshot: o resto (como `previewUrl`) cai fora. Capas só
 * das CDNs do iTunes e do Deezer; links só de serviços de música conhecidos.
 */
export function parseSongSnapshot(value: unknown): SongSnapshot | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "object" || Array.isArray(value)) throw invalidSong();
  const song = value as Record<string, unknown>;
  if (typeof song.provider !== "string" || !PROVIDERS.includes(song.provider)) {
    throw invalidSong();
  }
  return {
    provider: song.provider as SongSnapshot["provider"],
    providerId: optionalText(song.providerId, PROVIDER_ID_MAX),
    title: songText(song.title, SONG_TEXT_MAX),
    artist: songText(song.artist, SONG_TEXT_MAX),
    album: optionalText(song.album, SONG_TEXT_MAX),
    artworkUrl: optionalUrl(song.artworkUrl, isSafeArtworkUrl),
    url: optionalUrl(song.url, isSafeSongUrl),
  };
}

/**
 * Um resultado do provedor como o formulário vai devolver: endereços fora da
 * lista viram null (o resto da música serve) e o que não passa some.
 */
function safeResult(song: SongSnapshot): SongSnapshot[] {
  try {
    const parsed = parseSongSnapshot({
      ...song,
      artworkUrl: isSafeArtworkUrl(song.artworkUrl) ? song.artworkUrl : null,
      url: isSafeSongUrl(song.url) ? song.url : null,
    });
    return parsed ? [parsed] : [];
  } catch {
    return [];
  }
}

/** Roda a busca; só ServiceError passa para a reserva, o resto sobe. */
async function attempt(
  search: (term: string) => Promise<SongSnapshot[]>,
  term: string,
): Promise<SongSnapshot[] | null> {
  try {
    return await search(term);
  } catch (error) {
    if (error instanceof ServiceError) return null;
    throw error;
  }
}

/**
 * Busca músicas para o momento: termo de 1 a 100 caracteres, 30 buscas por
 * minuto por pessoa, iTunes primeiro e Deezer se ele falhar. O termo não vai
 * para log.
 */
export async function searchSongs(
  viewer: Viewer,
  q: string,
  deps: { itunes?: typeof searchItunes; deezer?: typeof searchDeezer } = {},
): Promise<SongSnapshot[]> {
  const term = typeof q === "string" ? q.trim() : "";
  if (term === "") {
    throw new ValidationError({
      message: "Escreva o nome de uma música ou de quem canta.",
    });
  }
  if (Array.from(term).length > TERM_MAX) {
    throw new ValidationError({ message: "A busca passou de 100 caracteres." });
  }
  await consumeRateLimit(`music:${viewer.id}`, SEARCH_LIMIT);

  const itunes = deps.itunes ?? searchItunes;
  const deezer = deps.deezer ?? searchDeezer;
  const found = (await attempt(itunes, term)) ?? (await attempt(deezer, term));
  if (found === null) throw new ServiceError({ message: UNAVAILABLE });
  return found.flatMap(safeResult);
}
