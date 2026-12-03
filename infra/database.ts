import { attachDatabasePool } from "@vercel/functions";
import {
  Client,
  Pool,
  type PoolClient,
  type QueryConfig,
  type QueryResult,
  type QueryResultRow,
} from "pg";

export type DatabaseConfig = {
  connectionString: string;
  max: number;
  idleTimeoutMillis: number;
};

/**
 * Lê a conexão do ambiente. Nunca escreve no console nem coloca valores do
 * ambiente em mensagens de erro (o clone-tabnews imprimia a senha; aqui não).
 */
export function getDatabaseConfig(
  env: Record<string, string | undefined> = process.env,
): DatabaseConfig {
  const connectionString = env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL não definida. Confira o .env.development ou as variáveis da Vercel.",
    );
  }
  return {
    connectionString,
    max: env.VERCEL === "1" ? 5 : 10,
    idleTimeoutMillis: 10000,
  };
}

let pool: Pool | undefined;

/** Um único Pool por processo. Na Vercel, fecha conexões ociosas antes de a função hibernar. */
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool(getDatabaseConfig());
    if (process.env.VERCEL === "1") attachDatabasePool(pool);
  }
  return pool;
}

/** Fecha o Pool deste processo, se houver. Os testes chamam ao fim de cada arquivo. */
export async function closePool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = undefined;
  await current.end();
}

/** Repassa o erro original e não escreve nada no console. */
export async function query<R extends QueryResultRow = QueryResultRow>(
  input: string | QueryConfig,
  values?: unknown[],
): Promise<QueryResult<R>> {
  if (typeof input === "string") return getPool().query<R>(input, values);
  return getPool().query<R>(input);
}

/** Cliente avulso e já conectado (para migrações). Quem chama encerra com `end()`. */
export async function getNewClient(): Promise<Client> {
  const client = new Client({
    connectionString: getDatabaseConfig().connectionString,
  });
  await client.connect();
  return client;
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

const database = { query, getNewClient, withTransaction, getPool, closePool };

export default database;
