export const WAIT_FOR_POSTGRES_ERROR =
  "O Postgres não respondeu. O Docker está rodando? Tente: npm run services:up";

export async function waitForPostgres(options: {
  check: () => Promise<void>;
  attempts?: number;
  delayMs?: number;
}): Promise<void> {
  const { check, attempts = 30, delayMs = 1000 } = options;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await check();
      return;
    } catch {
      if (attempt < attempts)
        await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(WAIT_FOR_POSTGRES_ERROR);
}
