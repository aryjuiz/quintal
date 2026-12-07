export type AvatarTone = "a" | "b" | "c";

const TONES: AvatarTone[] = ["a", "b", "c"];

/** Iniciais do primeiro e do último nome, como a pessoa escreveu. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toLocaleUpperCase("pt-BR");
}

/** Uma das cores de rosto dos tokens, sempre a mesma para o mesmo id. */
export function avatarTone(id: string): AvatarTone {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return TONES[hash % TONES.length];
}
