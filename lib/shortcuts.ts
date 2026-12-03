export type Shortcut = "musica" | "data";

const SHORTCUTS: Record<string, Shortcut> = {
  "/música": "musica",
  "/musica": "musica",
  "/data": "data",
};

/**
 * Reconhece um atalho do composer: a última linha inteira tem de ser o atalho
 * (`/música`, `/musica` ou `/data`). Devolve o texto sem essa linha.
 */
export function detectShortcut(
  text: string,
): { shortcut: Shortcut; text: string } | null {
  const lines = text.split("\n");
  const shortcut = SHORTCUTS[lines[lines.length - 1].normalize("NFC")];
  if (!shortcut) return null;
  return { shortcut, text: lines.slice(0, -1).join("\n") };
}
