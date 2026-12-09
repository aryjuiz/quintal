import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const TSX = path.resolve("node_modules/.bin/tsx");
const PROBE = path.resolve("tests/fixtures/passkey-rp-probe.mts");

/** O rpId que uma visita a `visit` recebe, com ou sem BETTER_AUTH_URL. */
async function rpIdFor(baseURL: string, visit: string) {
  const { stdout } = await run(TSX, [PROBE, baseURL, visit]);
  return JSON.parse(stdout.trim().split("\n").at(-1)!);
}

test("in production the passkey belongs to the BETTER_AUTH_URL host", async () => {
  expect(
    await rpIdFor(
      "https://quintal.example",
      "https://quintal-abc123.vercel.app",
    ),
  ).toEqual({ status: 200, rpId: "quintal.example" });
});

test("without BETTER_AUTH_URL (preview) it belongs to the visited host", async () => {
  expect(await rpIdFor("", "https://quintal-git-passkeys.vercel.app")).toEqual({
    status: 200,
    rpId: "quintal-git-passkeys.vercel.app",
  });
  expect(await rpIdFor("", "http://localhost:3000")).toEqual({
    status: 200,
    rpId: "localhost",
  });
});
