import { timingSafeEqual } from "node:crypto";

/**
 * O cabeçalho é exatamente `Bearer <segredo>`? Compara em tempo constante
 * (depois de conferir o tamanho, que timingSafeEqual exige igual). Sem
 * segredo configurado, nada passa.
 */
export function isCronAuthorized(
  header: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}
