import { ValidationError } from "infra/errors";
import { DEFAULT_TZ, isValidTimeZone, zonedInputToDate } from "lib/dates";
import type { Precision } from "lib/dates";
import { parseLocalInput } from "lib/local-input";
import { KINDS, PRECISIONS } from "models/moment-data";
import type { MomentInput, MomentKind } from "models/moment-data";

// A borda do composer: lê o formulário e devolve um MomentInput. O texto não
// é conferido aqui (validateMomentInput faz isso no model) nem vai para log.

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Lê `body`, `kind`, `occurred_local`, `occurred_precision` e `occurred_tz`.
 * Data vazia fica de fora (o model usa agora); data impossível, tipo ou
 * precisão desconhecidos viram ValidationError. O fuso vem do aparelho, não
 * da pessoa: um que o servidor não conhece vira São Paulo em vez de travar o
 * momento. A música entra na Task 9.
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
