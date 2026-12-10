import {
  cookieDaLuz,
  lerCookieDaLuz,
  luzValida,
  nivelValido,
} from "components/comodos/luz/luzes";

describe("luzValida", () => {
  test("uma luz que não é do cômodo cai na padrão dele", () => {
    expect(luzValida("livro", "neon")).toBe("abajur");
  });

  test("uma luz do cômodo vale", () => {
    expect(luzValida("filme", "rgb")).toBe("rgb");
  });

  test("lixo cai na padrão", () => {
    expect(luzValida("disco", undefined)).toBe("palco");
  });
});

describe("nivelValido", () => {
  test("limita ao máximo", () => {
    expect(nivelValido("9999")).toBe(100);
  });

  test("texto que não é número volta ao padrão", () => {
    expect(nivelValido("abc")).toBe(60);
  });

  test("limita ao mínimo, para nunca ficar escuro demais", () => {
    expect(nivelValido(3)).toBe(20);
  });

  test("arredonda", () => {
    expect(nivelValido("45.6")).toBe(46);
  });
});

describe("cookie da luz", () => {
  test("o nome leva o cômodo", () => {
    expect(cookieDaLuz("disco")).toBe("quintal-luz-disco");
  });

  test("lê luz e nível", () => {
    expect(lerCookieDaLuz("disco", "globo:45")).toEqual({
      luzInicial: "globo",
      nivelInicial: 45,
    });
  });

  test.each([
    ["livro", "<script>"],
    ["livro", undefined],
    ["livro", "neon:50"],
  ] as const)("%s com %s não vale", (comodo, valor) => {
    expect(lerCookieDaLuz(comodo, valor)).toBeNull();
  });

  test("nível fora da faixa é corrigido, não rejeitado", () => {
    expect(lerCookieDaLuz("livro", "vela:5000")).toEqual({
      luzInicial: "vela",
      nivelInicial: 100,
    });
  });
});
