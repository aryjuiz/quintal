import retry from "async-retry";
import database from "infra/database";
import { runPendingMigrations } from "infra/migrator";

/** Só para testes: apaga tudo do banco local. */
async function clearDatabase(): Promise<void> {
  await database.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
}

/** Espera o `next dev` responder 200 em /api/v1/status. */
async function waitForAllServices(): Promise<void> {
  await retry(
    async () => {
      const response = await fetch("http://localhost:3000/api/v1/status");
      if (response.status !== 200) throw new Error(`status ${response.status}`);
    },
    { retries: 100, maxTimeout: 1000 },
  );
}

const orchestrator = {
  waitForAllServices,
  clearDatabase,
  runPendingMigrations,
};

export default orchestrator;
