import { getPool } from "infra/database";

/** E-mail sem espaços nas pontas e em minúsculas. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** O ADMIN_EMAIL do ambiente, normalizado, ou null se não houver. */
export function adminEmail(): string | null {
  const admin = process.env.ADMIN_EMAIL;
  return admin ? normalizeEmail(admin) : null;
}

/**
 * Cadastro fechado: só o ADMIN_EMAIL ou quem já tem conta recebe um link.
 */
export async function canReceiveMagicLink(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (normalized === adminEmail()) return true;
  const result = await getPool().query(
    "SELECT 1 FROM users WHERE email = $1 LIMIT 1",
    [normalized],
  );
  return (result.rowCount ?? 0) > 0;
}
