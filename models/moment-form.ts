import { ValidationError } from "infra/errors";
import { DEFAULT_TZ, isValidTimeZone, zonedInputToDate } from "lib/dates";
import type { Precision } from "lib/dates";
import { parseLocalInput } from "lib/local-input";
import type { MomentInput, MomentKind } from "models/moment-data";

// A borda do composer: lê o formulário e devolve um MomentInput. O texto não
// é conferido aqui (validateMomentInput faz isso no model) nem vai para log.

const KINDS: readonly string[] = ["thought", "idea"];
const PRECISIONS: readonly string[] = ["minute", "day", "month", "year"];

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Lê `body`, `kind`, `occurred_local`, `occurred_precision` e `occurred_tz`.
 * Data vazia fica de fora (o model usa agora); data impossível, fuso, tipo ou
 * precisão desconhecidos viram ValidationError. A música entra na Task 9.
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
  const tz = field(formData, "occurred_tz");
  if (tz !== "" && !isValidTimeZone(tz)) {
    throw new ValidationError({ message: "Fuso horário inválido." });
  }

  const input: MomentInput = {
    body: field(formData, "body"),
    kind: kind as MomentKind,
    occurredPrecision: precision as Precision,
  };
  if (tz !== "") input.occurredTz = tz;

  const local = field(formData, "occurred_local");
  if (local !== "") {
    const full = parseLocalInput(local);
    if (full === null) throw new ValidationError({ message: "Data inválida." });
    input.occurredAt = zonedInputToDate(full, tz || DEFAULT_TZ);
  }
  return input;
}

/**
 * Para editar: sem data, o fuso também fica de fora, para updateMoment manter
 * os dois como estavam (trocar só o fuso moveria a hora local).
 */
export function momentEditFromForm(formData: FormData): MomentInput {
  const input = momentInputFromForm(formData);
  if (input.occurredAt === undefined) delete input.occurredTz;
  return input;
}
