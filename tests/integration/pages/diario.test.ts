import { createMoment } from "models/moment";
import orchestrator from "tests/orchestrator";

let cookie: string;
let viewer: Awaited<ReturnType<typeof orchestrator.createUser>>;
const diary = async () =>
  (await fetch("http://localhost:3000/diario", { headers: { cookie } })).text();

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  viewer = await orchestrator.createUser({
    email: "ana@quintal.local",
    name: "Ana",
  });
  await orchestrator.grantAllConsents(viewer.id);
  ({ cookie } = await orchestrator.signInAs("ana@quintal.local"));
});

test("an empty diary welcomes instead of asking to follow people", async () => {
  const html = await diary();
  expect(html).toContain("Escreva o primeiro registro do seu caderno.");
  expect(html).toContain("O que ficou de hoje?");
  expect(html).not.toContain("Puxa uma cadeira.");
});

test("moments show escaped, under Hoje, marked Só eu", async () => {
  await createMoment(viewer, {
    kind: "thought",
    body: '<script>alert(1)</script><img src=x onerror="alert(2)">',
  });
  const html = await diary();
  expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  expect(html).not.toContain("<script>alert(1)</script>");
  expect(html).not.toContain('onerror="alert(2)"');
  expect(html).toContain("Hoje");
  expect(html).toContain("Só eu");
});

test("after saving, ?salvo=1 shows a calm confirmation; otherwise nothing", async () => {
  const withNotice = await (
    await fetch("http://localhost:3000/diario?salvo=1", { headers: { cookie } })
  ).text();
  expect(withNotice).toContain("Guardado.");
  expect(await diary()).not.toContain("Guardado.");
  const odd = await (
    await fetch("http://localhost:3000/diario?salvo=talvez", {
      headers: { cookie },
    })
  ).text();
  expect(odd).not.toContain("Guardado.");
});

test("the diary wears the owner's ink and letter; search and Cômodos do not", async () => {
  const { updateDiaryStyle } = await import("models/diary-style");
  await updateDiaryStyle(viewer, {
    cor: "ameixa",
    capa: "pauta",
    letra: "maquina",
  });
  const html = await diary();
  expect(html).toContain("--font-escrita:var(--font-courier)");
  expect(html).toContain("--margem-diario");
  expect(html).toContain("#6e3a62");
  for (const path of ["/busca", "/comodos/biblioteca", "/circulo"]) {
    const other = await (
      await fetch(`http://localhost:3000${path}`, { headers: { cookie } })
    ).text();
    expect(other).toContain("<html");
    expect(other).not.toContain("--margem-diario");
    expect(other).not.toContain("--font-escrita:");
    expect(other).not.toContain("#6e3a62");
  }
});
