import { Client } from "pg";
import { getDatabaseConfig } from "../database";
import { waitForPostgres, WAIT_FOR_POSTGRES_ERROR } from "../wait-for-postgres";

async function check(): Promise<void> {
  const client = new Client({
    connectionString: getDatabaseConfig().connectionString,
  });
  try {
    await client.connect();
    await client.query("SELECT 1");
  } finally {
    await client.end().catch(() => {});
  }
}

waitForPostgres({ check }).then(
  () => process.stdout.write("Postgres pronto.\n"),
  () => {
    process.stderr.write(`${WAIT_FOR_POSTGRES_ERROR}\n`);
    process.exit(1);
  },
);
