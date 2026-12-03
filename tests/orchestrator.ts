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
  await retry(
    async () => {
      const response = await fetch(`${MAILPIT}/messages`);
      if (response.status !== 200) throw new Error(`status ${response.status}`);
    },
    { retries: 100, maxTimeout: 1000 },
  );
}

const MAILPIT = "http://localhost:8025/api/v1";

/** Só para testes: esvazia a caixa do Mailpit. */
async function deleteAllEmails(): Promise<void> {
  const response = await fetch(`${MAILPIT}/messages`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Mailpit ${response.status}`);
}

/** Só para testes: o e-mail mais recente do Mailpit, ou null. */
async function getLastEmail(): Promise<{
  to: string[];
  subject: string;
  text: string;
} | null> {
  const list = await fetch(`${MAILPIT}/messages`).then((r) => r.json());
  const last = list.messages?.[0];
  if (!last) return null;
  const message = await fetch(`${MAILPIT}/message/${last.ID}`).then((r) =>
    r.json(),
  );
  return {
    to: message.To.map((person: { Address: string }) => person.Address),
    subject: message.Subject,
    text: message.Text,
  };
}

const orchestrator = {
  waitForAllServices,
  deleteAllEmails,
  getLastEmail,
  clearDatabase,
  runPendingMigrations,
};

export default orchestrator;
