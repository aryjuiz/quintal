import { strFromU8, unzipSync } from "fflate";
import database from "infra/database";
import { NotFoundError } from "infra/errors";
import type { Audience } from "lib/audience";
import { readAudiences, setAudience } from "models/audience";
import {
  activePersonSql,
  canSeePerson,
  visiblePersonSql,
} from "models/authorization/people";
import { cancelDeletion, requestDeletion } from "models/account-deletion";
import { removeMember } from "models/circle";
import { buildExport } from "models/export";
import {
  createMoment,
  deleteMoment,
  findMomentForViewer,
  restoreMoment,
  updateMoment,
  type Moment,
} from "models/moment";
import type { TasteInput } from "models/moment-data";
import { listAuthorDiary, listDiary, listMomentDays } from "models/moment-list";
import { searchMoments } from "models/search";
import type { Viewer } from "models/session";
import { listShelfBooks, listShelfDiscs, listShelfFilms } from "models/shelf";
import orchestrator from "tests/orchestrator";

// A matriz de privacidade do beta: quem lê cada momento da Ana, por todo
// caminho de leitura. Uma pessoa nova ou um caminho novo é uma linha a mais.

const NOW = new Date("2026-12-09T15:00:00Z");
const WORD = "jabuticaba";
const TZ = "America/Sao_Paulo";

type Who = "ana" | "bia" | "edu" | "fabio" | "gabi";
type AnaKey = "privado" | "circulo" | "publico" | "apagado";
type Label = AnaKey | `bilhete-${Who}` | "circulo-bia";

const PEOPLE: Who[] = ["ana", "bia", "edu", "fabio", "gabi"];

/** O que cada pessoa lê da Ana. Bia é membro, Edu saiu, Fábio nunca esteve, Gabi entrou depois. */
const READS: Record<Who, AnaKey[]> = {
  ana: ["privado", "circulo", "publico"],
  bia: ["circulo", "publico"],
  edu: ["publico"],
  fabio: ["publico"],
  gabi: ["circulo", "publico"],
};

const viewers = {} as Record<Who | "caio" | "helena", Viewer>;
const ids = new Map<string, Label>();
const idOf = {} as Record<Label, string>;
const days = new Map<string, Label>();

const label = (id: string): Label => {
  const found = ids.get(id);
  if (!found) throw new Error(`Momento fora do elenco: ${id}`);
  return found;
};
const sorted = (labels: Label[]) => [...labels].sort();

async function write(
  who: Who,
  key: Label,
  day: string,
  audience: Audience,
  extra: { song?: boolean; taste?: TasteInput },
): Promise<Moment> {
  const moment = await createMoment(
    viewers[who],
    {
      kind: "thought",
      // Só os momentos da Ana levam a palavra da busca.
      body: who === "ana" ? `${key} ${WORD}` : `${key} de ${who}.`,
      occurredAt: new Date(`${day}T15:00:00Z`),
      audience,
      song: extra.song
        ? {
            provider: "itunes",
            providerId: `disco-${key}`,
            title: `Disco ${key}`,
            artist: "Artista",
            album: null,
            artworkUrl: `https://is1-ssl.mzstatic.com/image/thumb/${key}/400x400bb.jpg`,
            url: null,
          }
        : null,
      taste: extra.taste ?? null,
    },
    NOW,
  );
  ids.set(moment.id, key);
  idOf[key] = moment.id;
  days.set(day, key);
  return moment;
}

const book = (title: string): TasteInput => ({
  manual: { kind: "book", title, creator: "Autora", year: 2001 },
  status: "done",
  rating: 4,
});
const film = (title: string): TasteInput => ({
  manual: { kind: "film", title, creator: "Diretora", year: 2002 },
  status: "done",
  rating: null,
});

beforeAll(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  for (const who of [...PEOPLE, "caio", "helena"] as const) {
    viewers[who] = await orchestrator.createUser({
      email: `${who}@quintal.local`,
      name: who,
    });
  }
  const { ana, bia, edu, gabi } = viewers;
  await orchestrator.addToCircle(ana, bia);
  await orchestrator.addToCircle(ana, edu);

  await write("ana", "privado", "2026-12-01", "private", {
    song: true,
    taste: book("Livro privado"),
  });
  await write("ana", "circulo", "2026-12-02", "circle", {
    song: true,
    taste: film("Filme do círculo"),
  });
  await write("ana", "publico", "2026-12-03", "quintal", {
    song: true,
    taste: book("Livro público"),
  });
  const gone = await write("ana", "apagado", "2026-12-04", "circle", {
    song: true,
    taste: film("Filme apagado"),
  });
  await deleteMoment(ana, gone.id);

  // Cada outra pessoa escreve um público sem a palavra: aparece no diário dela, nunca no da Ana.
  const others: Who[] = ["bia", "edu", "fabio", "gabi"];
  for (const [n, who] of others.entries()) {
    await write(who, `bilhete-${who}`, `2026-12-0${5 + n}`, "quintal", {});
  }
  // A Bia está no círculo da Ana, mas a Ana não está no da Bia: não lê este.
  await write("bia", "circulo-bia", "2026-12-09", "circle", {});

  await removeMember(ana, edu.id); // Edu sai depois de os momentos existirem.
  await orchestrator.addToCircle(ana, gabi); // Gabi entra depois.
  await orchestrator.addToCircle(bia, viewers.caio);
});

/** O que cada pessoa escreveu e não apagou. */
const WROTE: Record<Who, Label[]> = {
  ana: READS.ana,
  bia: ["bilhete-bia", "circulo-bia"],
  edu: ["bilhete-edu"],
  fabio: ["bilhete-fabio"],
  gabi: ["bilhete-gabi"],
};
const own = (who: Who): Label[] => WROTE[who];

async function exportedIds(viewer: Viewer): Promise<string[]> {
  const files = unzipSync((await buildExport(viewer, NOW)).bytes);
  const json = JSON.parse(strFromU8(files["quintal.json"]));
  return json.momentos.map((moment: { id: string }) => moment.id);
}

async function readable(viewer: Viewer, keys: AnaKey[]): Promise<Label[]> {
  const seen: Label[] = [];
  for (const key of keys) {
    try {
      await findMomentForViewer(viewer, idOf[key]);
      seen.push(key);
    } catch (error) {
      expect(error).toBeInstanceOf(NotFoundError);
    }
  }
  return seen;
}

const DECEMBER = {
  from: new Date("2026-12-01T03:00:00Z"),
  to: new Date("2027-01-01T03:00:00Z"),
  tz: TZ,
};

type Path = {
  name: string;
  expected: (who: Who) => Label[];
  run: (viewer: Viewer) => Promise<Label[]>;
};

const ALL_ANA: AnaKey[] = ["privado", "circulo", "publico", "apagado"];
const onlyAna = (who: Who, labels: Label[]) => (who === "ana" ? labels : []);

const PATHS: Path[] = [
  {
    name: "findMomentForViewer",
    expected: (who) => READS[who],
    run: (viewer) => readable(viewer, ALL_ANA),
  },
  {
    name: "listAuthorDiary(ana)",
    expected: (who) => READS[who],
    run: async (viewer) =>
      (await listAuthorDiary(viewer, viewers.ana.id, {})).items.map((m) =>
        label(m.id),
      ),
  },
  {
    name: "searchMoments",
    expected: (who) => READS[who],
    run: async (viewer) =>
      (await searchMoments(viewer, WORD)).map((m) => label(m.id)),
  },
  {
    name: "listDiary",
    expected: own,
    run: async (viewer) =>
      (await listDiary(viewer)).items.map((m) => label(m.id)),
  },
  {
    name: "listMomentDays",
    expected: own,
    run: async (viewer) =>
      [...(await listMomentDays(viewer, DECEMBER))].map((day) => {
        const found = days.get(day);
        if (!found) throw new Error(`Dia fora do elenco: ${day}`);
        return found;
      }),
  },
  {
    name: "buildExport",
    expected: own,
    run: async (viewer) => (await exportedIds(viewer)).map(label),
  },
  {
    name: "listShelfDiscs",
    expected: (who) => onlyAna(who, READS.ana),
    run: async (viewer) =>
      (await listShelfDiscs(viewer)).map((disc) => label(disc.momentId)),
  },
  {
    name: "listShelfBooks",
    expected: (who) => onlyAna(who, ["privado", "publico"]),
    run: async (viewer) =>
      (await listShelfBooks(viewer)).map((item) => label(item.momentId)),
  },
  {
    name: "listShelfFilms",
    expected: (who) => onlyAna(who, ["circulo"]),
    run: async (viewer) =>
      (await listShelfFilms(viewer)).map((item) => label(item.momentId)),
  },
];

const CELLS = PEOPLE.flatMap((who) =>
  PATHS.map((path) => [who, path.name, path] as const),
);

test.each(CELLS)("%s through %s", async (who, _name, path) => {
  expect(sorted(await path.run(viewers[who]))).toEqual(
    sorted(path.expected(who)),
  );
});

test("reading is asymmetric: being in Ana's circle gives Ana nothing of Bia's", async () => {
  const { ana, bia, caio } = viewers;
  const id = idOf["circulo-bia"];
  await expect(findMomentForViewer(ana, id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  // A Ana vê a página da Bia só pelo bilhete público; o do círculo não entra.
  const page = await listAuthorDiary(ana, bia.id, {});
  expect(page.items.map((m) => label(m.id))).toEqual(["bilhete-bia"]);
  // Quem está no círculo da Bia lê: o momento é mesmo do círculo.
  await expect(findMomentForViewer(caio, id)).resolves.toMatchObject({ id });
});

test("deleted moments vanish for every reader", async () => {
  for (const who of PEOPLE) {
    for (const path of PATHS) {
      expect(await path.run(viewers[who])).not.toContain("apagado");
    }
  }
});

test("someone else's diary comes newest first, by the moment's date", async () => {
  const page = await listAuthorDiary(viewers.bia, viewers.ana.id, {
    limit: 1,
  });
  expect(page.items.map((m) => label(m.id))).toEqual(["publico"]);
  const rest = await listAuthorDiary(viewers.bia, viewers.ana.id, {
    cursor: page.nextCursor,
  });
  expect(rest.items.map((m) => label(m.id))).toEqual(["circulo"]);
  expect(rest.nextCursor).toBeNull();
});

test("a reader gets the author's name and @, never more", async () => {
  const moment = await findMomentForViewer(viewers.fabio, idOf.publico);
  expect(moment.author).toEqual({
    id: viewers.ana.id,
    name: "ana",
    username: expect.any(String),
  });
});

test("a circle member cannot write: update, delete, restore and audience are 404 and change nothing", async () => {
  const { ana, bia } = viewers;
  const id = idOf.circulo;
  const before = await findMomentForViewer(ana, id);
  await expect(
    updateMoment(bia, id, { kind: "idea", body: "Invadido." }, NOW),
  ).rejects.toBeInstanceOf(NotFoundError);
  await expect(deleteMoment(bia, id)).rejects.toBeInstanceOf(NotFoundError);
  await expect(restoreMoment(bia, id)).rejects.toBeInstanceOf(NotFoundError);
  await expect(restoreMoment(bia, idOf.apagado)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(
    database.withTransaction((client) =>
      setAudience(client, bia, id, "quintal"),
    ),
  ).rejects.toBeInstanceOf(NotFoundError);
  expect(await findMomentForViewer(ana, id)).toEqual(before);
  expect((await readAudiences(ana, [id])).get(id)).toBe("circle");
  await expect(findMomentForViewer(ana, idOf.apagado)).rejects.toBeInstanceOf(
    NotFoundError,
  );
});

describe("canSeePerson", () => {
  test("everyone who reads one of Ana's moments sees her", async () => {
    for (const who of PEOPLE) {
      expect(await canSeePerson(viewers[who], viewers.ana.id)).toBe(true);
    }
  });

  test("an author with only a private moment is invisible outside her circle", async () => {
    const { helena, bia, fabio } = viewers;
    await orchestrator.addToCircle(helena, bia);
    const secret = await createMoment(
      helena,
      { kind: "thought", body: `Segredo ${WORD}` },
      NOW,
    );

    expect(await canSeePerson(fabio, helena.id)).toBe(false);
    await expect(listAuthorDiary(fabio, helena.id, {})).rejects.toBeInstanceOf(
      NotFoundError,
    );

    expect(await canSeePerson(bia, helena.id)).toBe(true);
    expect((await listAuthorDiary(bia, helena.id, {})).items).toEqual([]);

    expect(await canSeePerson(helena, helena.id)).toBe(true);
    expect(
      (await listAuthorDiary(helena, helena.id, {})).items.map((m) => m.id),
    ).toEqual([secret.id]);
  });

  test("unknown and malformed ids are invisible, in one query", async () => {
    const query = jest.spyOn(database, "query");
    try {
      expect(
        await canSeePerson(viewers.bia, "00000000-0000-4000-8000-000000000000"),
      ).toBe(false);
      expect(query).toHaveBeenCalledTimes(1);
      for (const bad of ["", "1 OR 1=1", "x".repeat(300)]) {
        expect(await canSeePerson(viewers.bia, bad)).toBe(false);
      }
      expect(await canSeePerson(viewers.bia, 42 as never)).toBe(false);
      expect(query).toHaveBeenCalledTimes(1); // malformado nem chega ao banco
    } finally {
      query.mockRestore();
    }
    await expect(
      listAuthorDiary(viewers.bia, "1 OR 1=1", {}),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

/** As pessoas do elenco que o viewer vê, pelo fragmento de SQL e pelo canSeePerson. */
async function peopleSeenBySql(viewer: Viewer): Promise<string[]> {
  const result = await database.query<{ id: string }>({
    text: `SELECT u.id FROM users u WHERE ${visiblePersonSql("u", "$1")}`,
    values: [viewer.id],
  });
  const cast = new Set(Object.values(viewers).map((v) => v.id));
  return result.rows.map((r) => r.id).filter((id) => cast.has(id));
}

async function peopleSeenByFunction(viewer: Viewer): Promise<string[]> {
  const seen: string[] = [];
  for (const other of Object.values(viewers)) {
    if (await canSeePerson(viewer, other.id)) seen.push(other.id);
  }
  return seen;
}

async function expectSqlMatchesFunction(viewer: Viewer): Promise<string[]> {
  const bySql = (await peopleSeenBySql(viewer)).sort();
  expect(bySql).toEqual((await peopleSeenByFunction(viewer)).sort());
  return bySql;
}

describe("visiblePersonSql", () => {
  test("sees the same people as canSeePerson, for every viewer", async () => {
    for (const viewer of Object.values(viewers)) {
      await expectSqlMatchesFunction(viewer);
    }
  });

  test("self, circle member, public reader and stranger", async () => {
    const { ana, bia, fabio, helena } = viewers;
    expect(await peopleSeenBySql(ana)).toContain(ana.id);
    expect(await peopleSeenBySql(bia)).toContain(ana.id); // círculo
    expect(await peopleSeenBySql(fabio)).toContain(ana.id); // momento público
    // Helena só tem momentos privados e círculo vazio de quem não é dela.
    expect(await peopleSeenBySql(fabio)).not.toContain(helena.id);
    expect(await peopleSeenBySql(helena)).toContain(helena.id);
  });

  test("an open deletion request hides the person, cancelling brings her back", async () => {
    const { ana, bia, fabio } = viewers;
    await requestDeletion(ana, NOW);
    try {
      expect(await peopleSeenBySql(bia)).not.toContain(ana.id);
      expect(await peopleSeenBySql(fabio)).not.toContain(ana.id);
      expect(await peopleSeenBySql(ana)).toContain(ana.id);
      await expectSqlMatchesFunction(bia);
    } finally {
      await cancelDeletion(ana);
    }
    expect(await peopleSeenBySql(bia)).toContain(ana.id);
    expect(await peopleSeenBySql(fabio)).toContain(ana.id);
    await expectSqlMatchesFunction(bia);
  });
});

/** As pessoas do elenco que o viewer conta como ativas, pelo activePersonSql. */
async function activePeopleFor(viewer: Viewer): Promise<string[]> {
  const result = await database.query<{ id: string }>({
    text: `SELECT u.id FROM users u WHERE ${activePersonSql("u", "$1")}`,
    values: [viewer.id],
  });
  const cast = new Set(Object.values(viewers).map((v) => v.id));
  return result.rows.map((r) => r.id).filter((id) => cast.has(id));
}

describe("activePersonSql", () => {
  test("every account without an open deletion request, readable or not", async () => {
    const { fabio, helena } = viewers;
    // Fábio não lê nada da Helena, mas ela não pediu exclusão: está ativa.
    expect(await peopleSeenBySql(fabio)).not.toContain(helena.id);
    expect(await activePeopleFor(fabio)).toEqual(
      expect.arrayContaining(Object.values(viewers).map((v) => v.id)),
    );
  });

  test("an open deletion request leaves the person only to herself", async () => {
    const { ana, bia, fabio } = viewers;
    await requestDeletion(ana, NOW);
    try {
      expect(await activePeopleFor(bia)).not.toContain(ana.id);
      expect(await activePeopleFor(fabio)).not.toContain(ana.id);
      expect(await activePeopleFor(ana)).toContain(ana.id);
    } finally {
      await cancelDeletion(ana);
    }
    expect(await activePeopleFor(bia)).toContain(ana.id);
  });

  test("rejects a bad alias or parameter", () => {
    for (const bad of ["u; DROP TABLE users", "dr1", "person_moment", ""]) {
      expect(() => activePersonSql(bad, "$1")).toThrow();
    }
    for (const bad of ["1", "$x", "$1; --"]) {
      expect(() => activePersonSql("u", bad)).toThrow();
    }
  });
});

test("a circle grant pointing to someone else's circle opens nothing", async () => {
  const { ana, bia, caio } = viewers;
  const circle = await database.query({
    text: "SELECT id FROM circles WHERE owner_id = $1",
    values: [bia.id],
  });
  await database.query({
    text: `INSERT INTO moment_grants (moment_id, target, circle_id)
           VALUES ($1, 'circle', $2)`,
    values: [idOf.privado, circle.rows[0].id],
  });
  try {
    await expect(
      findMomentForViewer(caio, idOf.privado),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect((await searchMoments(caio, WORD)).map((m) => label(m.id))).toEqual([
      "publico",
    ]);
    expect(
      (await listAuthorDiary(caio, ana.id, {})).items.map((m) => label(m.id)),
    ).toEqual(["publico"]);
    // A Bia continua lendo pelo círculo da Ana, não pelo dela.
    expect(sorted(await readable(bia, ALL_ANA))).toEqual(sorted(READS.bia));
  } finally {
    await database.query({
      text: "DELETE FROM moment_grants WHERE moment_id = $1",
      values: [idOf.privado],
    });
  }
});

describe("an account in the deletion grace period", () => {
  afterAll(async () => {
    await cancelDeletion(viewers.ana);
  });

  test("vanishes for everyone else at once and stays whole for Ana", async () => {
    await requestDeletion(viewers.ana, NOW);
    for (const who of PEOPLE) {
      for (const path of PATHS) {
        // A página da Ana vira 404 para os outros: nenhum momento, nem a página.
        const seen = sorted(
          await path.run(viewers[who]).catch((error) => {
            expect(error).toBeInstanceOf(NotFoundError);
            expect(path.name).toBe("listAuthorDiary(ana)");
            return [];
          }),
        );
        if (who === "ana") {
          expect(seen).toEqual(sorted(path.expected(who)));
        } else {
          // Nada da Ana; o que é de outra pessoa fica.
          expect(seen).toEqual(
            sorted(
              path
                .expected(who)
                .filter((l) => !["privado", "circulo", "publico"].includes(l)),
            ),
          );
        }
      }
      expect(await canSeePerson(viewers[who], viewers.ana.id)).toBe(
        who === "ana",
      );
    }
    await expect(
      findMomentForViewer(viewers.bia, idOf.circulo),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      listAuthorDiary(viewers.bia, viewers.ana.id, {}),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(await searchMoments(viewers.bia, WORD)).toEqual([]);
  });

  test("cancelling brings back exactly what the table says", async () => {
    await cancelDeletion(viewers.ana);
    for (const who of PEOPLE) {
      for (const path of PATHS) {
        expect(sorted(await path.run(viewers[who]))).toEqual(
          sorted(path.expected(who)),
        );
      }
      expect(await canSeePerson(viewers[who], viewers.ana.id)).toBe(true);
    }
  });
});
