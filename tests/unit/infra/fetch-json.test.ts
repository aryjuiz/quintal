import { fetchProviderJson } from "infra/providers/fetch-json";

const saved = process.env.PRIVACY_CONTACT_EMAIL;

afterEach(() => {
  if (saved === undefined) delete process.env.PRIVACY_CONTACT_EMAIL;
  else process.env.PRIVACY_CONTACT_EMAIL = saved;
});

async function userAgent(
  provider: "openlibrary" | "itunes" | "deezer" | "tmdb",
) {
  const fetchImpl = jest.fn().mockResolvedValue(Response.json({}));
  await fetchProviderJson(
    provider,
    new URL("https://example.test/x"),
    fetchImpl,
  );
  return fetchImpl.mock.calls[0][1].headers["user-agent"];
}

test("the Open Library gets the privacy contact in the User-Agent, as it asks", async () => {
  process.env.PRIVACY_CONTACT_EMAIL = "contato@quintal.test";
  expect(await userAgent("openlibrary")).toBe(
    "Quintal/0.1 (diario pessoal; contato@quintal.test)",
  );
});

test("without the variable (or with it empty) there is no contact, and nothing breaks", async () => {
  delete process.env.PRIVACY_CONTACT_EMAIL;
  expect(await userAgent("openlibrary")).toBe("Quintal/0.1 (diario pessoal)");
  process.env.PRIVACY_CONTACT_EMAIL = "  ";
  expect(await userAgent("openlibrary")).toBe("Quintal/0.1 (diario pessoal)");
});

test("other providers never get the email: the TMDB key already identifies the app", async () => {
  process.env.PRIVACY_CONTACT_EMAIL = "contato@quintal.test";
  for (const provider of ["itunes", "deezer", "tmdb"] as const) {
    expect(await userAgent(provider)).toBe("Quintal/0.1 (diario pessoal)");
  }
});
