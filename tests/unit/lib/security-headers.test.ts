import {
  buildContentSecurityPolicy,
  createNonce,
  STATIC_SECURITY_HEADERS,
} from "lib/security-headers";

test("production CSP is exactly the strict, nonce-based policy", () => {
  expect(buildContentSecurityPolicy("abc123", { isDev: false })).toBe(
    "default-src 'self'; script-src 'self' 'nonce-abc123' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
  );
});

test("development allows eval for React and keeps http", () => {
  const csp = buildContentSecurityPolicy("abc123", { isDev: true });
  expect(csp).toContain(
    "script-src 'self' 'nonce-abc123' 'strict-dynamic' 'unsafe-eval'",
  );
  expect(csp).not.toContain("upgrade-insecure-requests");
});

test("styles take no nonce, or the browser would ignore 'unsafe-inline'", () => {
  // O motion escreve style inline; com um nonce em style-src, o navegador
  // passaria a ignorar o 'unsafe-inline' e bloquearia esses estilos.
  const csp = buildContentSecurityPolicy("abc123", { isDev: false });
  const styleSrc = csp.split("; ").find((d) => d.startsWith("style-src"));
  expect(styleSrc).toBe("style-src 'self' 'unsafe-inline'");
});

test("covers never load straight from the CDNs", () => {
  // Capas e fotos passam pelo /_next/image: o navegador só fala com o Quintal.
  const csp = buildContentSecurityPolicy("abc123", { isDev: false });
  for (const host of [
    "mzstatic",
    "dzcdn",
    "openlibrary",
    "archive.org",
    "wikimedia",
  ]) {
    expect(csp).not.toContain(host);
  }
});

test("each nonce is new and safe inside the header", () => {
  const first = createNonce();
  expect(first).toMatch(/^[A-Za-z0-9+/]+=*$/);
  expect(first.length).toBeGreaterThanOrEqual(24);
  expect(createNonce()).not.toBe(first);
});

test("no geolocation, camera or microphone, and no referrer", () => {
  expect(STATIC_SECURITY_HEADERS).toEqual({
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Permissions-Policy":
      "geolocation=(), camera=(), microphone=(), browsing-topics=()",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  });
});

describe("photo storage origin", () => {
  const R2 = "https://conta.r2.cloudflarestorage.com";

  test("goes into img-src and connect-src, and nowhere else", () => {
    // O 302 da foto e o PUT do upload vão direto ao bucket.
    const csp = buildContentSecurityPolicy("abc123", {
      isDev: false,
      storageOrigin: R2,
    });
    const directives = csp.split("; ");
    expect(directives).toContain(`img-src 'self' blob: data: ${R2}`);
    expect(directives).toContain(`connect-src 'self' ${R2}`);
    expect(directives.filter((d) => d.includes(R2))).toHaveLength(2);
  });

  test("without it (local driver) the policy is the same as before", () => {
    const before = buildContentSecurityPolicy("abc123", { isDev: false });
    expect(
      buildContentSecurityPolicy("abc123", {
        isDev: false,
        storageOrigin: null,
      }),
    ).toBe(before);
  });
});
