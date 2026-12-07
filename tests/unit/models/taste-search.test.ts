import { ServiceError } from "infra/errors";
import { searchFilms } from "models/taste-search";
import { consumeRateLimit } from "models/rate-limit";

jest.mock("models/rate-limit", () => ({ consumeRateLimit: jest.fn() }));

const viewer = {
  id: "u1",
  email: "ana@quintal.local",
  name: "Ana",
  role: "member" as const,
};
const saved = process.env.TMDB_API_KEY;

afterEach(() => {
  if (saved === undefined) delete process.env.TMDB_API_KEY;
  else process.env.TMDB_API_KEY = saved;
});

test("without TMDB_API_KEY the film search says it is not set up, before any request or limit", async () => {
  delete process.env.TMDB_API_KEY;
  const fetchSpy = jest.spyOn(global, "fetch");
  const error = await searchFilms(viewer, "central do brasil").catch(
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ServiceError);
  expect((error as ServiceError).message).toBe(
    "A busca de filmes ainda não foi configurada. Você pode escrever o filme à mão.",
  );
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(consumeRateLimit).not.toHaveBeenCalled();
  fetchSpy.mockRestore();
});

test("an empty key counts as missing", async () => {
  process.env.TMDB_API_KEY = "   ";
  await expect(searchFilms(viewer, "x")).rejects.toThrow(
    "A busca de filmes ainda não foi configurada.",
  );
});
