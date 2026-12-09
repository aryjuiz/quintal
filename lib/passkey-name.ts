// O nome de uma passkey: o que /conta mostra para a pessoa reconhecer o
// aparelho. Funções puras, usadas no navegador (sugestão) e na borda (validação).

export const PASSKEY_NAME_MAX = 60;

/** O nome que a passkey ganha quando a pessoa não dá nenhum. */
export const DEFAULT_PASSKEY_NAME = "Passkey";

const DEVICES: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Macintosh|Mac OS X/, "Mac"],
  [/Windows/, "Windows"],
  [/CrOS/, "Chromebook"],
  [/Linux/, "Linux"],
];

/** "iPhone", "Mac", "Windows"…: o aparelho em que a passkey está nascendo. */
export function suggestPasskeyName(userAgent: string): string {
  return (
    DEVICES.find(([pattern]) => pattern.test(userAgent))?.[1] ??
    DEFAULT_PASSKEY_NAME
  );
}

const CONTROL = /[\u0000-\u001f\u007f]/;

/**
 * Sem espaços nas pontas e com até PASSKEY_NAME_MAX caracteres (não bytes).
 * Vazio vira `null`, e o servidor escolhe o nome.
 */
export function normalizePasskeyName(
  value: unknown,
): { ok: true; name: string | null } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, name: null };
  if (typeof value !== "string" || CONTROL.test(value)) return { ok: false };
  const name = value.trim();
  if (!name) return { ok: true, name: null };
  if ([...name].length > PASSKEY_NAME_MAX) return { ok: false };
  return { ok: true, name };
}
