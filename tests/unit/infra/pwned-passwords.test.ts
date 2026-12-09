import { createHash } from "node:crypto";
import { isPasswordPwned } from "infra/pwned-passwords";

const sha1 = (text: string) =>
  createHash("sha1").update(text).digest("hex").toUpperCase();

const LEAKED = "senha-que-vazou-123";
const HASH = sha1(LEAKED);
const BASE = "https://hibp.test/range/";

/** Uma resposta do HIBP com a linha `suffix:count`, mais o enchimento. */
const rangeBody = (lines: string[]) =>
  [...lines, "0000000000000000000000000000000000A:0"].join("\r\n");

function fakeFetch(response: () => Promise<Response> | Response) {
  return jest.fn(async (url: string | URL | Request, init?: RequestInit) => {
    void url;
    void init;
    return response();
  });
}

test("sends only the first five characters of the SHA-1, with padding", async () => {
  const fetch = fakeFetch(() => new Response(rangeBody([])));
  await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE });
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, init] = fetch.mock.calls[0];
  expect(String(url)).toBe(`${BASE}${HASH.slice(0, 5)}`);
  expect(String(url)).not.toContain(HASH.slice(5));
  expect(String(url)).not.toContain(LEAKED);
  const headers = new Headers(init?.headers);
  expect(headers.get("add-padding")).toBe("true");
  expect(headers.get("user-agent")).toBe("Quintal");
});

test("a suffix listed with a positive count is pwned", async () => {
  const fetch = fakeFetch(
    () => new Response(rangeBody([`${HASH.slice(5)}:42`])),
  );
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBe(true);
});

test("the match ignores case in the suffix", async () => {
  const fetch = fakeFetch(
    () => new Response(rangeBody([`${HASH.slice(5).toLowerCase()}:3`])),
  );
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBe(true);
});

test("a padding line (count 0) does not count as pwned", async () => {
  const fetch = fakeFetch(
    () => new Response(rangeBody([`${HASH.slice(5)}:0`])),
  );
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBe(false);
});

test("a suffix that is not listed is not pwned", async () => {
  const fetch = fakeFetch(() => new Response(rangeBody(["ABCDEF:9"])));
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBe(false);
});

test("an error status means unknown (null), not pwned", async () => {
  const fetch = fakeFetch(() => new Response("", { status: 503 }));
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBeNull();
});

test("a network failure means unknown (null)", async () => {
  const fetch = fakeFetch(() => Promise.reject(new TypeError("fetch failed")));
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBeNull();
});

test("a slow service is abandoned after the timeout", async () => {
  const fetch = jest.fn(
    (url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        void url;
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      }),
  );
  const started = Date.now();
  const result = await isPasswordPwned(LEAKED, {
    fetch,
    baseUrl: BASE,
    timeoutMs: 50,
  });
  expect(result).toBeNull();
  expect(Date.now() - started).toBeLessThan(2000);
});

test("a malformed count means unknown (null)", async () => {
  const fetch = fakeFetch(
    () => new Response(rangeBody([`${HASH.slice(5)}:muitos`])),
  );
  expect(await isPasswordPwned(LEAKED, { fetch, baseUrl: BASE })).toBeNull();
});
