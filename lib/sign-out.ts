/**
 * O que fazer depois de pedir o fim da sessão. Só sai da tela quando o
 * servidor confirmou; com erro ou sem resposta (null) a sessão pode estar viva.
 */
export function afterSignOut(
  result: { error?: unknown } | null,
): "leave" | "stay" {
  return result !== null && !result.error ? "leave" : "stay";
}
