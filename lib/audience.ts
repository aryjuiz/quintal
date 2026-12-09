import { ValidationError } from "infra/errors";

/** Quem pode ler um momento: só o autor, o círculo ou todo o Quintal. */
export type Audience = "private" | "circle" | "quintal";

export const AUDIENCES: readonly Audience[] = ["private", "circle", "quintal"];

/** `undefined` e `""` são privado; qualquer outro valor fora da lista é erro. */
export function parseAudience(input: unknown): Audience {
  if (input === undefined || input === "") return "private";
  if (typeof input === "string" && AUDIENCES.includes(input as Audience)) {
    return input as Audience;
  }
  throw new ValidationError({ message: "Plateia inválida." });
}

/** Verdadeiro quando a plateia cresce (private < circle < quintal). */
export function widens(before: Audience, after: Audience): boolean {
  return AUDIENCES.indexOf(after) > AUDIENCES.indexOf(before);
}
