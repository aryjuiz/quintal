import { unzipSync, strFromU8 } from "fflate";
import database from "infra/database";
import { createMoment, deleteMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

const URL = "http://localhost:3000/api/v1/me/export";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("downloads only my own moments, privately", async () => {
  const ana = await orchestrator.createUser({
    email: "ana@quintal.local",
    name: "Ana",
  });
  const bia = await orchestrator.createUser({ email: "bia@quintal.local" });
  await orchestrator.grantAllConsents(ana.id);
  await createMoment(ana, { kind: "thought", body: "Fica no export." });
  await deleteMoment(
    ana,
    (await createMoment(ana, { kind: "thought", body: "Excluído." })).id,
  );
  await createMoment(bia, { kind: "thought", body: "Da Bia." });
  const { cookie } = await orchestrator.signInAs("ana@quintal.local");

  const response = await fetch(URL, { headers: { cookie } });
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("content-disposition")).toMatch(
    /^attachment; filename="quintal-\d{4}-\d{2}-\d{2}\.zip"$/,
  );

  const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
  const json = JSON.parse(strFromU8(files["quintal.json"]));
  expect(json.formato).toBe("quintal-export/1");
  expect(json.conta.email).toBe("ana@quintal.local");
  expect(
    json.momentos.map((moment: { texto: string }) => moment.texto),
  ).toEqual(["Fica no export."]);
  expect(JSON.stringify(json)).not.toContain("Da Bia.");
  expect(JSON.stringify(json)).not.toContain("Excluído.");
  const momentFiles = Object.keys(files).filter((name) =>
    name.startsWith("momentos/"),
  );
  expect(momentFiles).toHaveLength(1);
  expect(momentFiles[0]).toMatch(
    /^momentos\/\d{4}\/\d{2}\/\d{4}-\d{2}-\d{2}-\d{4}-[0-9a-f]{8}\.md$/,
  );
  expect(strFromU8(files[momentFiles[0]])).toContain("Fica no export.");
  expect(Object.keys(files)).toContain("LEIA-ME.txt");

  const audit = await database.query(
    "SELECT action, metadata FROM audit_events WHERE user_id = $1",
    [ana.id],
  );
  expect(audit.rows.map((row) => row.action)).toContain("export.downloaded");
  expect(JSON.stringify(audit.rows)).not.toContain("Fica no export.");
});

test("still works for someone who withdrew a consent (LGPD)", async () => {
  const caio = await orchestrator.createUser({ email: "caio@quintal.local" });
  await createMoment(caio, { kind: "idea", body: "Antes de retirar." });
  const { cookie } = await orchestrator.signInAs("caio@quintal.local");
  const response = await fetch(URL, { headers: { cookie } });
  expect(response.status).toBe(200);
  const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
  expect(JSON.parse(strFromU8(files["quintal.json"])).consentimentos).toEqual(
    [],
  );
});

test("lists my passkeys by name and date, never the public key", async () => {
  const dani = await orchestrator.createUser({ email: "dani@quintal.local" });
  const eli = await orchestrator.createUser({ email: "eli@quintal.local" });
  const mine = await orchestrator.createPasskey(dani.id, {
    name: "iPhone",
    createdAt: new Date("2026-12-04T15:30:00Z"),
  });
  const theirs = await orchestrator.createPasskey(eli.id, { name: "Do Eli" });
  const { cookie } = await orchestrator.signInAs("dani@quintal.local");

  const response = await fetch(URL, { headers: { cookie } });
  const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
  const text = strFromU8(files["quintal.json"]);
  expect(JSON.parse(text).passkeys).toEqual([
    { nome: "iPhone", criada_em: "2026-12-04T15:30:00.000Z" },
  ]);
  expect(text).not.toContain(mine.publicKey);
  expect(text).not.toContain("credencial-");
  expect(text).not.toContain(theirs.publicKey);
  expect(text).not.toContain("Do Eli");
});

test("requires a session", async () => {
  expect((await fetch(URL)).status).toBe(401);
});
