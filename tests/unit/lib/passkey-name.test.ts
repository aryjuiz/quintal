import {
  PASSKEY_NAME_MAX,
  normalizePasskeyName,
  suggestPasskeyName,
} from "lib/passkey-name";

describe("suggestPasskeyName", () => {
  test.each([
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15",
      "iPhone",
    ],
    [
      "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15",
      "iPad",
    ],
    [
      "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0",
      "Android",
    ],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
      "Mac",
    ],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0", "Windows"],
    ["Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) Chrome/131.0", "Chromebook"],
    ["Mozilla/5.0 (X11; Linux x86_64) Firefox/133.0", "Linux"],
    ["", "Passkey"],
  ])("%s → %s", (userAgent, name) => {
    expect(suggestPasskeyName(userAgent)).toBe(name);
  });
});

describe("normalizePasskeyName", () => {
  test("trims and keeps a valid name", () => {
    expect(normalizePasskeyName("  Mac da sala ")).toEqual({
      ok: true,
      name: "Mac da sala",
    });
  });

  test("blank or missing means no name (the server picks one)", () => {
    expect(normalizePasskeyName(undefined)).toEqual({ ok: true, name: null });
    expect(normalizePasskeyName("   ")).toEqual({ ok: true, name: null });
  });

  test("counts characters, not bytes, up to the limit", () => {
    expect(normalizePasskeyName("ç".repeat(PASSKEY_NAME_MAX))).toEqual({
      ok: true,
      name: "ç".repeat(PASSKEY_NAME_MAX),
    });
    expect(normalizePasskeyName("🌱".repeat(PASSKEY_NAME_MAX)).ok).toBe(true);
    expect(normalizePasskeyName("x".repeat(PASSKEY_NAME_MAX + 1)).ok).toBe(
      false,
    );
  });

  test("refuses other types and control characters", () => {
    expect(normalizePasskeyName(42).ok).toBe(false);
    expect(normalizePasskeyName("Mac\nda sala").ok).toBe(false);
  });
});
