import {
  waitForPostgres,
  WAIT_FOR_POSTGRES_ERROR,
} from "infra/wait-for-postgres";

test("gives up with a clear message after the last attempt", async () => {
  const check = jest.fn().mockRejectedValue(new Error("ECONNREFUSED"));
  await expect(
    waitForPostgres({ check, attempts: 3, delayMs: 0 }),
  ).rejects.toThrow(WAIT_FOR_POSTGRES_ERROR);
  expect(check).toHaveBeenCalledTimes(3);
});

test("resolves as soon as Postgres answers", async () => {
  const check = jest
    .fn()
    .mockRejectedValueOnce(new Error("ECONNREFUSED"))
    .mockResolvedValue(undefined);
  await expect(
    waitForPostgres({ check, attempts: 3, delayMs: 0 }),
  ).resolves.toBeUndefined();
  expect(check).toHaveBeenCalledTimes(2);
});
