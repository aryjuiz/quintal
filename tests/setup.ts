import { closePool } from "infra/database";

// Cada arquivo de teste tem o próprio Pool; sem fechar, as conexões ociosas
// se acumulam e o /api/v1/status passa a contar as do Jest também.
afterAll(async () => {
  await closePool();
});
