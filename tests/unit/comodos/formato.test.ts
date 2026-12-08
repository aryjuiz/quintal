import {
  commonsThumbUrl,
  formatRating,
  formatWhen,
  itunesArtworkUrl,
  ropeDrop,
  shortWhen,
  starsText,
  wikipediaPtFileUrl,
} from "components/comodos/formato";

describe("itunesArtworkUrl", () => {
  const base =
    "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/16/fe/be/16febeb7/19UMGIM66061.rgb.jpg/100x100bb.jpg";

  test("troca o tamanho no fim do caminho", () => {
    expect(itunesArtworkUrl(base, 600)).toBe(
      "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/16/fe/be/16febeb7/19UMGIM66061.rgb.jpg/600x600bb.jpg",
    );
  });

  test("arredonda e limita o tamanho entre 60 e 1200", () => {
    expect(itunesArtworkUrl(base, 10)).toMatch(/\/60x60bb\.jpg$/);
    expect(itunesArtworkUrl(base, 5000)).toMatch(/\/1200x1200bb\.jpg$/);
    expect(itunesArtworkUrl(base, 333.4)).toMatch(/\/333x333bb\.jpg$/);
  });

  test("recusa endereço fora do mzstatic", () => {
    expect(() =>
      itunesArtworkUrl("https://example.com/a/100x100bb.jpg", 600),
    ).toThrow("mzstatic");
    expect(() =>
      itunesArtworkUrl("http://is1-ssl.mzstatic.com/a/100x100bb.jpg", 600),
    ).toThrow("mzstatic");
  });
});

describe("commonsThumbUrl", () => {
  test("monta a miniatura no degrau padrão do Wikimedia", () => {
    expect(
      commonsThumbUrl("c/c5/Museu_de_Arte_Sacra_de_Paraty_01.jpg", 480),
    ).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Museu_de_Arte_Sacra_de_Paraty_01.jpg/500px-Museu_de_Arte_Sacra_de_Paraty_01.jpg",
    );
  });

  test("sobe para o próximo degrau e para no maior", () => {
    expect(commonsThumbUrl("a/ab/X.jpg", 501)).toContain("/960px-X.jpg");
    expect(commonsThumbUrl("a/ab/X.jpg", 9999)).toContain("/1280px-X.jpg");
  });

  test("codifica acentos e parênteses do nome do arquivo", () => {
    expect(commonsThumbUrl("a/a7/Lençóis_(2018).jpg", 330)).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Len%C3%A7%C3%B3is_%282018%29.jpg/330px-Len%C3%A7%C3%B3is_%282018%29.jpg",
    );
  });

  test("recusa caminho que não seja hash/hash/arquivo", () => {
    expect(() => commonsThumbUrl("../../etc/passwd", 500)).toThrow();
    expect(() => commonsThumbUrl("X.jpg", 500)).toThrow();
  });
});

describe("wikipediaPtFileUrl", () => {
  test("aponta para o arquivo local da Wikipédia em português", () => {
    expect(wikipediaPtFileUrl("2/29/Central_do_Brasil_poster.jpg")).toBe(
      "https://upload.wikimedia.org/wikipedia/pt/2/29/Central_do_Brasil_poster.jpg",
    );
  });
});

describe("nota", () => {
  test("formatRating usa vírgula decimal", () => {
    expect(formatRating(4.5)).toBe("4,5 de 5");
    expect(formatRating(5)).toBe("5 de 5");
  });

  test("starsText desenha estrelas inteiras e meia", () => {
    expect(starsText(4.5)).toBe("★★★★½");
    expect(starsText(3)).toBe("★★★");
  });

  test("recusa nota fora de 0,5 a 5 em passos de meio", () => {
    expect(() => formatRating(0)).toThrow();
    expect(() => starsText(5.5)).toThrow();
    expect(() => starsText(4.2)).toThrow();
  });
});

describe("datas", () => {
  test("formatWhen respeita a precisão guardada", () => {
    expect(formatWhen({ date: "2026-12-02", precision: "day" })).toBe(
      "2 de dezembro de 2026",
    );
    expect(formatWhen({ date: "2026-11-01", precision: "month" })).toBe(
      "novembro de 2026",
    );
    expect(formatWhen({ date: "2019-01-01", precision: "year" })).toBe("2019");
  });

  test("o dia não escorrega no fuso de São Paulo", () => {
    expect(formatWhen({ date: "2026-01-01", precision: "day" })).toBe(
      "1 de janeiro de 2026",
    );
  });

  test("shortWhen é curto e sem ponto, para a legenda à mão", () => {
    expect(shortWhen({ date: "2026-12-02", precision: "day" })).toBe(
      "dez 2026",
    );
    expect(shortWhen({ date: "2019-01-01", precision: "year" })).toBe("2019");
  });

  test("recusa data malformada", () => {
    expect(() =>
      formatWhen({ date: "02/12/2026", precision: "day" }),
    ).toThrow();
  });
});

describe("ropeDrop", () => {
  test("a corda verga mais no meio e quase nada nas pontas", () => {
    const drops = [0, 1, 2, 3].map((index) => ropeDrop(index, 4, 24));
    expect(drops[1]).toBeGreaterThan(drops[0]);
    expect(drops[1]).toBe(drops[2]);
    expect(drops[0]).toBe(drops[3]);
    expect(Math.max(...drops)).toBeLessThanOrEqual(24);
  });

  test("uma foto sozinha fica no ponto mais baixo", () => {
    expect(ropeDrop(0, 1, 24)).toBe(24);
  });

  test("recusa índice fora da corda", () => {
    expect(() => ropeDrop(4, 4, 24)).toThrow();
  });
});
