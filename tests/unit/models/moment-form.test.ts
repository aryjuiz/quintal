import { momentEditFromForm, momentInputFromForm } from "models/moment-form";

test("reads the composer fields in the person's time zone", () => {
  const form = new FormData();
  form.set("body", "Pão torto e perfeito");
  form.set("kind", "thought");
  form.set("occurred_local", "2026-12-03T10:12");
  form.set("occurred_precision", "minute");
  form.set("occurred_tz", "America/Sao_Paulo");
  expect(momentInputFromForm(form)).toEqual({
    body: "Pão torto e perfeito",
    kind: "thought",
    occurredAt: new Date("2026-12-03T13:12:00Z"),
    occurredPrecision: "minute",
    occurredTz: "America/Sao_Paulo",
  });
});

const formWith = (fields: Record<string, string>) => {
  const form = new FormData();
  form.set("body", "Um momento");
  form.set("kind", "idea");
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

test("an empty date means now: the model fills it in", () => {
  const input = momentInputFromForm(
    formWith({ occurred_local: "", occurred_tz: "Europe/Lisbon" }),
  );
  expect(input.occurredAt).toBeUndefined();
  expect(input.occurredTz).toBe("Europe/Lisbon");
  expect(input.kind).toBe("idea");
});

test("shorter dates follow the precision chosen", () => {
  const month = momentInputFromForm(
    formWith({
      occurred_local: "2026-11",
      occurred_precision: "month",
      occurred_tz: "America/Sao_Paulo",
    }),
  );
  expect(month.occurredAt).toEqual(new Date("2026-11-01T03:00:00Z"));
  expect(month.occurredPrecision).toBe("month");
  const day = momentInputFromForm(
    formWith({ occurred_local: "2026-12-02", occurred_precision: "day" }),
  );
  expect(day.occurredAt).toEqual(new Date("2026-12-02T03:00:00Z"));
});

test("impossible dates are refused instead of rolling over", () => {
  for (const local of [
    "2026-02-31T10:00",
    "2026-13-01T10:00",
    "2026-12-03T25:61",
    "2026-02-30",
    "03/12/2026",
    "2026-12-3",
  ]) {
    expect(() =>
      momentInputFromForm(formWith({ occurred_local: local })),
    ).toThrow("Data inválida.");
  }
});

test("a device zone the server does not know falls back to São Paulo", () => {
  // O fuso vem do aparelho, não da pessoa: recusar travaria todo momento.
  const now = momentInputFromForm(formWith({ occurred_tz: "Etc/Unknown" }));
  expect(now.occurredTz).toBe("America/Sao_Paulo");
  const dated = momentInputFromForm(
    formWith({
      occurred_local: "2026-12-03T10:12",
      occurred_tz: "Marte/Olimpo",
    }),
  );
  expect(dated.occurredTz).toBe("America/Sao_Paulo");
  expect(dated.occurredAt).toEqual(new Date("2026-12-03T13:12:00Z"));
});

test("unknown kinds and precisions are refused", () => {
  expect(() => momentInputFromForm(formWith({ kind: "rant" }))).toThrow(
    "Tipo de momento inválido.",
  );
  expect(() =>
    momentInputFromForm(formWith({ occurred_precision: "week" })),
  ).toThrow("Precisão de data inválida.");
});

test("editing without a date keeps the old date and zone together", () => {
  const edit = momentEditFromForm(
    formWith({ occurred_local: "", occurred_tz: "Asia/Tokyo" }),
  );
  expect(edit.occurredAt).toBeUndefined();
  expect(edit.occurredTz).toBeUndefined();
  const dated = momentEditFromForm(
    formWith({ occurred_local: "2026-12-01T08:00", occurred_tz: "Asia/Tokyo" }),
  );
  expect(dated.occurredTz).toBe("Asia/Tokyo");
  expect(dated.occurredAt).toEqual(new Date("2026-11-30T23:00:00Z"));
});

test("editing without a date never changes the precision alone", () => {
  const edit = momentEditFromForm(
    formWith({
      occurred_local: "",
      occurred_precision: "minute",
      occurred_tz: "America/Sao_Paulo",
    }),
  );
  expect(edit.occurredAt).toBeUndefined();
  expect(edit.occurredTz).toBeUndefined();
  expect(edit.occurredPrecision).toBeUndefined();
});

test("editing back to now sends date, zone and precision together", () => {
  const edit = momentEditFromForm(
    formWith({
      occurred_local: "2026-12-03T18:30",
      occurred_precision: "minute",
      occurred_tz: "America/Sao_Paulo",
    }),
  );
  expect(edit).toMatchObject({
    occurredAt: new Date("2026-12-03T21:30:00Z"),
    occurredPrecision: "minute",
    occurredTz: "America/Sao_Paulo",
  });
});

describe("the song field", () => {
  const song = {
    provider: "itunes",
    providerId: "1440833098",
    title: "Águas de Março",
    artist: "Elis Regina & Tom Jobim",
    album: "Elis & Tom",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/x/300x300bb.jpg",
    url: "https://music.apple.com/br/album/x",
  };

  test("a chosen song arrives as JSON and is checked", () => {
    const input = momentInputFromForm(
      formWith({ song: JSON.stringify({ ...song, previewUrl: "x" }) }),
    );
    expect(input.song).toEqual(song);
  });

  test("an empty field means no song; editing with it empty takes the song off", () => {
    expect(momentInputFromForm(formWith({ song: "" })).song).toBeNull();
    expect(momentEditFromForm(formWith({ song: "" })).song).toBeNull();
  });

  test("editing without the field keeps the song that was there", () => {
    expect(momentEditFromForm(formWith({})).song).toBeUndefined();
    expect("song" in momentEditFromForm(formWith({}))).toBe(false);
  });

  test("broken JSON or an unsafe song is refused", () => {
    for (const value of [
      "{",
      "Águas de Março",
      JSON.stringify({ ...song, url: "javascript:alert(1)" }),
    ]) {
      expect(() => momentInputFromForm(formWith({ song: value }))).toThrow(
        "Música inválida.",
      );
    }
  });
});

describe("the hidden taste field", () => {
  const ITEM = "11111111-1111-4111-8111-111111111111";

  test("absent keeps the book when editing; empty takes it off", () => {
    expect(momentInputFromForm(formWith({})).taste).toBeUndefined();
    expect(momentInputFromForm(formWith({ taste: "" })).taste).toBeNull();
  });

  test("a catalog item or a book written by hand, with status and rating", () => {
    expect(
      momentInputFromForm(
        formWith({
          taste: JSON.stringify({ itemId: ITEM, status: "done", rating: 4.5 }),
        }),
      ).taste,
    ).toEqual({ itemId: ITEM, status: "done", rating: 4.5 });
    expect(
      momentInputFromForm(
        formWith({
          taste: JSON.stringify({
            manual: {
              kind: "book",
              title: " Caderno ",
              creator: null,
              year: null,
            },
            status: "want",
            rating: null,
            extra: "fica de fora",
          }),
        }),
      ).taste,
    ).toEqual({
      manual: { kind: "book", title: "Caderno", creator: null, year: null },
      status: "want",
      rating: null,
    });
  });

  test("anything else is Obra inválida", () => {
    for (const taste of ["{", "null", "42", '"livro"', '{"itemId":"x"}']) {
      expect(() => momentInputFromForm(formWith({ taste }))).toThrow(
        "Obra inválida.",
      );
    }
  });
});

test("the place field: absent keeps, empty removes, JSON picks, anything else is refused", () => {
  expect("place" in momentInputFromForm(formWith({}))).toBe(false);
  expect(momentInputFromForm(formWith({ place: "" })).place).toBeNull();
  const id = "5b0d2c1e-8a41-4f7e-9c33-2f1d6a8b7e90";
  expect(
    momentInputFromForm(formWith({ place: JSON.stringify({ placeId: id }) }))
      .place,
  ).toEqual({ placeId: id });
  for (const bad of ["{", "3", "null", '{"placeId":3}', '{"placeId":"x"}']) {
    expect(() => momentInputFromForm(formWith({ place: bad }))).toThrow(
      "Lugar inválido.",
    );
  }
});
