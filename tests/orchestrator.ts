import database from "infra/database";
import { runPendingMigrations } from "infra/migrator";

/** Só para testes: apaga tudo do banco local. */
async function clearDatabase(): Promise<void> {
  await database.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
}

const orchestrator = { clearDatabase, runPendingMigrations };

export default orchestrator;
