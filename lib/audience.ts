import { ValidationError } from "infra/errors";
import type { Person } from "models/circle";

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

const LABELS: Record<Audience, string> = {
  private: "Só eu",
  circle: "Círculo",
  quintal: "Público",
};

export function audienceLabel(audience: Audience): string {
  return LABELS[audience];
}

/** Até este número os nomes vão todos na frase; acima, "e mais gente". */
const NAMED_MAX = 3;

/** A frase que diz, sem número, quem vai ler. */
export function audienceSentence(
  audience: Audience,
  members: Person[],
): string {
  if (audience === "private") return "Só você vai ler.";
  if (audience === "quintal") return "Quem tem conta no Quintal vai ler.";
  if (members.length === 0) {
    return "Seu círculo ainda está vazio. Só você vai ler.";
  }
  const names = members.map((person) => person.name);
  if (names.length <= NAMED_MAX) {
    const list = new Intl.ListFormat("pt-BR", {
      style: "long",
      type: "conjunction",
    }).format(names);
    return `Seu círculo vai ler: ${list}.`;
  }
  return `${names.slice(0, NAMED_MAX).join(", ")} e mais gente do seu círculo vão ler.`;
}
