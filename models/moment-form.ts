import { ValidationError } from "infra/errors";
import { DEFAULT_TZ, isValidTimeZone, zonedInputToDate } from "lib/dates";
import type { Precision } from "lib/dates";
import { parseAudience } from "lib/audience";
import { parseLocalInput } from "lib/local-input";
import { KINDS, PRECISIONS } from "models/moment-data";
import type {
  MomentInput,
  MomentKind,
  PlaceInput,
  SongSnapshot,
  TasteInput,
} from "models/moment-data";
import { parseSongSnapshot } from "models/music";
import { parsePlaceInput } from "models/place";
import { parseTasteInput } from "models/taste";

// A borda do composer: lê o formulário e devolve um MomentInput. O texto não
// é conferido aqui (validateMomentInput faz isso no model) nem vai para log.

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * O campo oculto `song` (JSON do seletor). Ausente: undefined (editar mantém
 * a música de antes). Vazio: null (sem música; ao editar, tira a música).
 * Qualquer outro valor passa por parseSongSnapshot.
 */
function songFromForm(formData: FormData): SongSnapshot | null | undefined {
  const value = formData.get("song");
  if (value === null) return undefined;
  if (typeof value !== "string") {
    throw new ValidationError({ message: "Música inválida." });
  }
  if (value === "") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new ValidationError({ message: "Música inválida." });
  }
  // Um texto, número ou null em JSON não é uma música: é inválido.
  if (parsed === null || typeof parsed !== "object") {
    throw new ValidationError({ message: "Música inválida." });
  }
  return parseSongSnapshot(parsed);
}

/**
 * O campo oculto `taste` (JSON do seletor de livro), com as mesmas regras do
 * `song`: ausente mantém, vazio tira, o resto passa por parseTasteInput.
 */
function tasteFromForm(formData: FormData): TasteInput | null | undefined {
  const value = formData.get("taste");
  if (value === null) return undefined;
  const invalid = () => new ValidationError({ message: "Obra inválida." });
  if (typeof value !== "string") throw invalid();
  if (value === "") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw invalid();
  }
  if (parsed === null || typeof parsed !== "object") throw invalid();
  return parseTasteInput(parsed);
}

/** O campo oculto `place`, com as mesmas regras: ausente mantém, vazio tira. */
function placeFromForm(formData: FormData): PlaceInput | null | undefined {
  const value = formData.get("place");
  if (value === null) return undefined;
  if (typeof value !== "string") return parsePlaceInput(undefined);
  if (value === "") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return parsePlaceInput(undefined);
  }
  return parsePlaceInput(parsed);
}

/**
 * O campo oculto `media` (JSON `[{ id, alt }]`): ausente mantém, vazio ou
 * `[]` tira todas. Cada item é conferido no model (parseMediaInput).
 */
function mediaFromForm(formData: FormData): MomentInput["media"] {
  const value = formData.get("media");
  if (value === null) return undefined;
  const invalid = () => new ValidationError({ message: "Foto inválida." });
  if (typeof value !== "string") throw invalid();
  if (value === "") return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw invalid();
  }
  if (!Array.isArray(parsed)) throw invalid();
  return parsed;
}

/**
 * Lê `body`, `kind`, `occurred_local`, `occurred_precision`, `occurred_tz`,
 * `song`, `taste`, `place`, `media` e `audience`. Data vazia fica de fora (o model usa agora); data
 * impossível, tipo ou precisão desconhecidos viram ValidationError. O fuso vem
 * do aparelho, não da pessoa: um que o servidor não conhece vira São Paulo em
 * vez de travar o momento.
 */
export function momentInputFromForm(formData: FormData): MomentInput {
  const kind = field(formData, "kind") || "thought";
  if (!KINDS.includes(kind)) {
    throw new ValidationError({ message: "Tipo de momento inválido." });
  }
  const precision = field(formData, "occurred_precision") || "minute";
  if (!PRECISIONS.includes(precision)) {
    throw new ValidationError({ message: "Precisão de data inválida." });
  }
  const deviceTz = field(formData, "occurred_tz");
  const tz =
    deviceTz === "" || isValidTimeZone(deviceTz) ? deviceTz : DEFAULT_TZ;

  const input: MomentInput = {
    body: field(formData, "body"),
    kind: kind as MomentKind,
    occurredPrecision: precision as Precision,
  };
  if (tz !== "") input.occurredTz = tz;
  const song = songFromForm(formData);
  if (song !== undefined) input.song = song;
  const taste = tasteFromForm(formData);
  if (taste !== undefined) input.taste = taste;
  const place = placeFromForm(formData);
  if (place !== undefined) input.place = place;
  const media = mediaFromForm(formData);
  if (media !== undefined) input.media = media;

  // Ausente (formulário antigo): editar mantém a plateia. Presente, vale.
  if (formData.get("audience") !== null) {
    input.audience = parseAudience(field(formData, "audience"));
  }

  const local = field(formData, "occurred_local");
  if (local !== "") {
    const full = parseLocalInput(local);
    if (full === null) throw new ValidationError({ message: "Data inválida." });
    input.occurredAt = zonedInputToDate(full, tz || DEFAULT_TZ);
  }
  return input;
}

/**
 * Para editar: data, fuso e precisão andam juntos. Sem data, os três ficam de
 * fora e updateMoment mantém os de antes (trocar só o fuso moveria a hora
 * local; trocar só a precisão arredondaria a data antiga em silêncio).
 */
export function momentEditFromForm(formData: FormData): MomentInput {
  const input = momentInputFromForm(formData);
  if (input.occurredAt === undefined) {
    delete input.occurredTz;
    delete input.occurredPrecision;
  }
  return input;
}

/** O `confirmado=1` que o composer manda depois do "Dividir". */
export function confirmedFromForm(formData: FormData): boolean {
  return formData.get("confirmado") === "1";
}
