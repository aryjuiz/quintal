import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Entry, entryFromMoment, type EntryData } from "components/entry/Entry";
import type { Moment, SongSnapshot } from "models/moment-data";

const moment: Moment = {
  id: "11111111-1111-4111-8111-111111111111",
  authorId: "22222222-2222-4222-8222-222222222222",
  author: {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Ana",
    username: "ana",
  },
  kind: "thought",
  body: "Chuva fina e café passado.",
  occurredAt: new Date("2026-12-05T01:14:00.000Z"),
  occurredTz: "America/Sao_Paulo",
  occurredPrecision: "minute",
  song: null,
  taste: null,
  place: null,
  media: [],
  createdAt: new Date("2026-12-05T01:14:00.000Z"),
  updatedAt: new Date("2026-12-05T01:14:00.000Z"),
};

const song: SongSnapshot = {
  provider: "itunes",
  providerId: "1",
  title: "Clube da Esquina",
  artist: "Milton Nascimento e Lô Borges",
  album: null,
  artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
  url: null,
};

const render = (entry: EntryData) =>
  renderToString(createElement(Entry, { entry }));
const renderMoment = (m: Moment) => render(entryFromMoment(m));

const own: EntryData = {
  id: "own",
  author: { kind: "own" },
  time: { iso: "2026-12-05T01:14:00.000Z", text: "22:14" },
  audience: "private",
  body: "Só texto.",
};

const friend: EntryData = {
  id: "friend",
  author: {
    kind: "friend",
    name: "Lia Moreira",
    avatarUrl: "https://is1-ssl.mzstatic.com/rosto.jpg",
  },
  time: { iso: "2026-12-04T23:40:00.000Z", text: "20:40" },
  audience: "circle",
  body: "Revi depois de dez anos.",
  work: {
    comodo: "filme",
    title: "Central do Brasil",
    by: "Walter Salles",
    year: 1998,
    coverUrl: "https://is1-ssl.mzstatic.com/poster.jpg",
    rating: 4.5,
  },
  replies: [
    { name: "Ary", avatarUrl: null, text: "Vamos ver juntos?", isViewer: true },
    {
      name: "Lia",
      avatarUrl: "https://is1-ssl.mzstatic.com/rosto.jpg",
      text: "Quinta. Eu levo o lenço.",
    },
  ],
  actions: ["reply", "save", "want"],
};

const group: EntryData = {
  id: "group",
  author: {
    kind: "group",
    name: "Cineclube da quinta",
    mark: "C",
    color: "filme",
    byline: "Caio escreveu",
  },
  time: { iso: "2026-12-04T16:30:00.000Z", text: "13:30" },
  audience: "group",
  body: "Quinta que vem: Bacurau, 20h.",
  actions: ["reply", "want"],
};

const photos: EntryData = {
  id: "photos",
  author: { kind: "own" },
  time: { iso: "2026-12-04T00:50:00.000Z", text: "21:50" },
  audience: "private",
  place: "Lençóis Maranhenses",
  body: "Ainda tem areia na mochila.",
  photos: [
    { src: "https://is1-ssl.mzstatic.com/1.jpg", alt: "Dunas com lagoas" },
    { src: "https://is1-ssl.mzstatic.com/2.jpg", alt: "Serra ao pôr do sol" },
    { src: "https://is1-ssl.mzstatic.com/3.jpg", alt: "Praia vista do alto" },
  ],
  photosMore: 4,
  destination: "No Varal, em Viagens",
};

test("a text-only moment of the minute: no image, the time and Só eu, no name", () => {
  const html = renderMoment(moment);
  expect(html).not.toContain("<img");
  expect(html).toContain("22:14");
  expect(html).toContain("<time");
  expect(html).toContain("Só eu");
  expect(html).not.toContain("--cor");
  expect(html).not.toContain("Lia");
});

test("a song with artwork becomes an album on the margin of the Discoteca", () => {
  const html = renderMoment({ ...moment, song });
  expect(html).toContain("<img");
  expect(html).toContain('alt="Capa de Clube da Esquina"');
  expect(html).toContain('class="cover disco"');
  expect(html).toContain("Na Discoteca");
  expect(html).toContain("--cor:var(--comodo-disco)");
  expect(html).not.toContain("Música:");
});

test("the disc destination links to the Discoteca", () => {
  const html = renderMoment({ ...moment, song });
  expect(html).toMatch(/<a [^>]*href="\/comodos\/discoteca"[^>]*>/);
  expect(html).toContain("Na Discoteca");
});

test("a song without artwork stays on the song line, with the album margin", () => {
  const html = renderMoment({ ...moment, song: { ...song, artworkUrl: null } });
  expect(html).not.toContain("<img");
  expect(html).toContain("Música:");
  expect(html).toContain("--cor:var(--comodo-disco)");
});

test("a moment of the day shows no time", () => {
  const html = renderMoment({ ...moment, occurredPrecision: "day" });
  expect(html).not.toContain("<time");
});

test("an idea says so, without capitals", () => {
  const html = renderMoment({ ...moment, kind: "idea" });
  expect(html).toContain("Ideia");
  expect(html).not.toContain("IDEIA");
});

test("a long unbroken word wraps anywhere in the body", () => {
  const long = "uma_palavra_muito_longa_sem_espacos_".repeat(6);
  const html = renderMoment({ ...moment, body: long });
  expect(html).toContain(`class="body"`);
  expect(html).toContain(long);
  const css = readFileSync(
    join(process.cwd(), "components/entry/entry.module.css"),
    "utf8",
  );
  const rule = css.match(/\.body\s*\{([^}]*)\}/);
  expect(rule?.[1]).toContain("overflow-wrap: anywhere");
});

test("the body goes as text: markup is escaped", () => {
  const html = render({ ...own, body: "<img src=x onerror=alert(1)>" });
  expect(html).not.toContain("<img src=x");
  expect(html).toContain("&lt;img src=x");
});

test("a friend's entry comes with the face, the name and the note background", () => {
  const html = render(friend);
  expect(html).toContain("Lia Moreira");
  expect(html).toMatch(
    /<img[^>]*alt=""[^>]*class="face"|<img[^>]*class="face"[^>]*alt=""/,
  );
  expect(html).toContain("bilhete");
  expect(html).toContain("para o círculo");
  expect(html).toContain("--cor:var(--comodo-filme)");
  expect(html).toContain('alt="Pôster de Central do Brasil"');
  expect(html).toContain("Walter Salles, 1998");
  expect(html).toContain('aria-label="Nota 4,5 de 5"');
});

test("a friend without a photo gets initials in the face spot", () => {
  const html = render({
    ...friend,
    author: { kind: "friend", name: "Lia Moreira", avatarUrl: null },
    work: undefined,
    replies: undefined,
  });
  expect(html).not.toContain("<img");
  expect(html).toContain(">LM<");
});

test("a group entry shows the square mark and who wrote, without audience", () => {
  const html = render(group);
  expect(html).toContain("groupMark");
  expect(html).toMatch(/class="groupMark"[^>]*>C</);
  expect(html).toContain("Cineclube da quinta");
  expect(html).toContain("Caio escreveu");
  expect(html).toContain("bilhete");
  expect(html).not.toContain("Só eu");
  expect(html).not.toContain("para o círculo");
  expect(html).toContain('aria-label="Vou"');
});

test("two replies hang in the conversation, with no count", () => {
  const html = render(friend);
  expect(html.match(/class="reply"/g)).toHaveLength(2);
  expect(html).toContain("Quinta. Eu levo o lenço.");
  expect(html).toContain("Você");
  expect(html).not.toContain("respostas");
});

test("each action is named, even when its visible label hides on the phone", () => {
  const html = render(friend);
  expect(html).toContain('aria-label="Responder"');
  expect(html).toContain('aria-label="Guardar"');
  expect(html).toContain('aria-label="Quero ver"');
});

test("photos fill the strip with +N on the last one and their destination", () => {
  const html = render(photos);
  expect(html.match(/<img/g)).toHaveLength(3);
  expect(html).toContain('alt="Dunas com lagoas"');
  expect(html).toContain("+4");
  expect(html).toContain("No Varal, em Viagens");
  expect(html).toContain("Lençóis Maranhenses");
  expect(html).toContain("--cor:var(--comodo-foto)");
});

test("the menu slot lands in the entry", () => {
  const html = renderToString(
    createElement(Entry, {
      entry: own,
      menu: createElement("button", { type: "button" }, "Opções"),
    }),
  );
  expect(html).toContain("Opções");
});

test("no variant uses a middle dot", () => {
  for (const entry of [own, friend, group, photos]) {
    expect(render(entry)).not.toContain("·");
  }
  expect(renderMoment({ ...moment, song })).not.toContain("·");
});

describe("a moment with a book", () => {
  const taste: NonNullable<Moment["taste"]> = {
    item: {
      id: "33333333-3333-4333-8333-333333333333",
      kind: "book",
      provider: "openlibrary",
      title: "Grande sertão",
      creator: "João Guimarães Rosa",
      year: 1956,
      coverUrl: "https://covers.openlibrary.org/b/id/13909068-M.jpg",
    },
    status: "done",
    rating: 4.5,
  };

  test("becomes a book on the margin of the Biblioteca, with stars and shelf", () => {
    const html = renderMoment({ ...moment, taste });
    expect(html).toContain('alt="Capa de Grande sertão"');
    expect(html).toContain('class="cover livro"');
    expect(html).toContain("João Guimarães Rosa, 1956");
    expect(html).toContain('aria-label="Nota 4,5 de 5"');
    expect(html).toContain("Na Biblioteca, em Lidos");
    expect(html).toMatch(/<a [^>]*href="\/comodos\/biblioteca"[^>]*>/);
    expect(html).toContain("--cor:var(--comodo-livro)");
  });

  test("the book takes the object spot; the song goes to the song line", () => {
    const html = renderMoment({ ...moment, taste, song });
    expect(html).toContain('class="cover livro"');
    expect(html).not.toContain('class="cover disco"');
    expect(html).toContain("Música:");
    expect(html).toContain("Clube da Esquina");
  });

  test("a wanted book written by hand: no cover, no stars, no empty author", () => {
    const html = renderMoment({
      ...moment,
      taste: {
        item: {
          ...taste.item,
          provider: "manual",
          creator: null,
          coverUrl: null,
        },
        status: "want",
        rating: null,
      },
    });
    expect(html).not.toContain("<img");
    expect(html).toContain("Grande sertão");
    expect(html).toContain(">1956<");
    expect(html).not.toContain(", 1956");
    expect(html).not.toContain("Nota");
    expect(html).toContain("Na Biblioteca, em Quero ler");
  });
});

test("a film goes to the Locadora, with a poster and the Vistos shelf", () => {
  const html = renderMoment({
    ...moment,
    taste: {
      item: {
        id: "44444444-4444-4444-8444-444444444444",
        kind: "film",
        provider: "tmdb",
        title: "Central do Brasil",
        creator: null,
        year: 1998,
        coverUrl: "https://image.tmdb.org/t/p/w342/abc.jpg",
      },
      status: "again",
      rating: 5,
    },
  });
  expect(html).toContain('alt="Pôster de Central do Brasil"');
  expect(html).toContain('class="cover filme"');
  expect(html).toContain("Na Locadora, em Vistos");
  expect(html).toMatch(/<a [^>]*href="\/comodos\/locadora"[^>]*>/);
  expect(html).toContain("--cor:var(--comodo-filme)");
});

describe("a moment with photos", () => {
  const withPhotos: Moment = {
    ...moment,
    media: [
      {
        id: "44444444-4444-4444-8444-444444444444",
        width: 4000,
        height: 3000,
        placeholder: "data:image/webp;base64,UklGRg==",
        alt: "Mar de ressaca em Itaúna",
      },
      {
        id: "55555555-5555-4555-8555-555555555555",
        width: 3000,
        height: 4000,
        placeholder: "data:image/webp;base64,UklGRh==",
        alt: null,
      },
    ],
  };

  test("each photo goes by the stable route, with its size and blur", () => {
    // Na grade (2 ou mais), a sm basta: sem otimizador não há srcset.
    expect(entryFromMoment(withPhotos).photos).toEqual([
      {
        src: "/api/v1/media/44444444-4444-4444-8444-444444444444/sm",
        alt: "Mar de ressaca em Itaúna",
        width: 4000,
        height: 3000,
        placeholder: "data:image/webp;base64,UklGRg==",
      },
      {
        src: "/api/v1/media/55555555-5555-4555-8555-555555555555/sm",
        alt: "Foto",
        width: 3000,
        height: 4000,
        placeholder: "data:image/webp;base64,UklGRh==",
      },
    ]);
  });

  test("private photos skip the optimizer and paint the photo margin", () => {
    // O /_next/image guardaria uma foto privada num cache de todos.
    const html = renderMoment(withPhotos);
    expect(html).not.toContain("/_next/image");
    expect(html).toContain(
      'src="/api/v1/media/44444444-4444-4444-8444-444444444444/sm"',
    );
    expect(html).toContain('alt="Mar de ressaca em Itaúna"');
    expect(html).toContain('alt="Foto"');
    expect(html).toContain("data:image/webp;base64,UklGRg==");
    expect(html).toContain("var(--comodo-foto)");
  });

  test("a photo alone is shown big, so it takes the md", () => {
    const one = { ...withPhotos, media: withPhotos.media.slice(1) };
    expect(entryFromMoment(one).photos?.map((photo) => photo.src)).toEqual([
      "/api/v1/media/55555555-5555-4555-8555-555555555555/md",
    ]);
  });

  test("a moment without photos has no strip", () => {
    expect(entryFromMoment(moment).photos).toBeUndefined();
  });
});

test("an own moment with an unknown audience shows no audience label", () => {
  const html = render(entryFromMoment(moment, null));
  expect(html).not.toContain("Só eu");
  expect(html).not.toContain("Círculo");
  const known = render(entryFromMoment(moment, "quintal"));
  expect(known).toContain("Público");
});

test("a moment with a place shows its label in the entry line", () => {
  const place = {
    id: "33333333-3333-4333-8333-333333333333",
    precision: "district" as const,
    name: "Lapa",
    district: null,
    city: "Rio de Janeiro",
    state: "Rio de Janeiro",
    countryCode: "BR",
  };
  const html = renderMoment({ ...moment, place });
  expect(html).toContain("Lapa, Rio de Janeiro");
  expect(renderMoment(moment)).not.toContain("Rio de Janeiro");
});
