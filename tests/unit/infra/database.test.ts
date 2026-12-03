import { getDatabaseConfig } from "infra/database";

describe("getDatabaseConfig", () => {
  test("uses DATABASE_URL and a small pool on Vercel", () => {
    const url = "postgres://user:s3cr3t@host:5432/db";
    expect(getDatabaseConfig({ DATABASE_URL: url })).toEqual({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 10000,
    });
    expect(getDatabaseConfig({ DATABASE_URL: url, VERCEL: "1" }).max).toBe(5);
  });

  test("names the missing variable without printing env values", () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => getDatabaseConfig({ POSTGRES_PASSWORD: "s3cr3t" })).toThrow(
      "DATABASE_URL não definida. Confira o .env.development ou as variáveis da Vercel.",
    );
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});
