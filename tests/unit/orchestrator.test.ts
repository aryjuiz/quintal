import database from "infra/database";
import orchestrator from "tests/orchestrator";

const original = process.env.DATABASE_URL;

afterEach(() => {
  process.env.DATABASE_URL = original;
  jest.restoreAllMocks();
});

test("clearDatabase refuses a database outside this machine", async () => {
  const query = jest.spyOn(database, "query");
  for (const url of [
    "postgres://u:p@ep-x.sa-east-1.aws.neon.tech/db?sslmode=verify-full",
    "postgres://u:p@10.0.0.5:5432/quintal",
    "postgres://u:p@localhost.exemplo.com:5432/quintal",
  ]) {
    process.env.DATABASE_URL = url;
    await expect(orchestrator.clearDatabase()).rejects.toThrow(
      "clearDatabase só apaga um banco local",
    );
  }
  expect(query).not.toHaveBeenCalled();
});

test("clearDatabase still runs against the local database", async () => {
  const query = jest.spyOn(database, "query").mockResolvedValue({} as never);
  for (const host of ["localhost", "127.0.0.1"]) {
    process.env.DATABASE_URL = `postgres://u:p@${host}:5433/quintal`;
    await orchestrator.clearDatabase();
  }
  expect(query).toHaveBeenCalledTimes(2);
});
