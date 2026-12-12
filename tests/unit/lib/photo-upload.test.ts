import {
  checkPickedFiles,
  needsHeicConversion,
  PICKED_MESSAGES,
} from "lib/photo-upload";

const MB = 1024 * 1024;
const jpeg = (name: string, size = 3 * MB) => ({
  type: "image/jpeg",
  name,
  size,
});

describe("needsHeicConversion", () => {
  test("HEIC e HEIF pelo tipo", () => {
    expect(needsHeicConversion({ type: "image/heic", name: "a.heic" })).toBe(
      true,
    );
    expect(needsHeicConversion({ type: "image/heif", name: "a" })).toBe(true);
  });

  test("HEIC pela extensão quando o navegador não diz o tipo", () => {
    expect(needsHeicConversion({ type: "", name: "IMG_0001.HEIC" })).toBe(true);
    expect(needsHeicConversion({ type: "", name: "praia.heif" })).toBe(true);
  });

  test("JPEG e arquivo sem tipo nem extensão HEIC não convertem", () => {
    expect(needsHeicConversion({ type: "image/jpeg", name: "a.jpg" })).toBe(
      false,
    );
    expect(needsHeicConversion({ type: "", name: "nota.txt" })).toBe(false);
  });
});

describe("checkPickedFiles", () => {
  test("aceita JPEG, PNG, WebP e HEIC que cabem", () => {
    const files = [
      jpeg("a.jpg"),
      { type: "image/png", name: "b.png", size: MB },
      { type: "image/webp", name: "c.webp", size: MB },
      { type: "", name: "IMG_0001.HEIC", size: 2 * MB },
    ];
    expect(checkPickedFiles(files, 0)).toEqual({ ok: files, problem: null });
  });

  test("recusa GIF e segue com as outras", () => {
    const gif = { type: "image/gif", name: "anima.gif", size: MB };
    const result = checkPickedFiles([gif, jpeg("a.jpg")], 0);
    expect(result.ok).toEqual([jpeg("a.jpg")]);
    expect(result.problem).toBe("type");
    expect(PICKED_MESSAGES.type).toBe("Use fotos em JPEG, PNG, WebP ou HEIC.");
  });

  test("recusa a foto de 41 MB", () => {
    const big = jpeg("grande.jpg", 41 * MB);
    const result = checkPickedFiles([big, jpeg("a.jpg")], 1);
    expect(result.ok).toEqual([jpeg("a.jpg")]);
    expect(result.problem).toBe("size");
    expect(PICKED_MESSAGES.size).toBe("Essa foto passou de 40 MB.");
  });

  test("aceita a de 40 MB em cheio", () => {
    const edge = jpeg("limite.jpg", 40 * MB);
    expect(checkPickedFiles([edge], 0)).toEqual({ ok: [edge], problem: null });
  });

  test("a quinta foto não cabe", () => {
    const files = [jpeg("1.jpg"), jpeg("2.jpg"), jpeg("3.jpg")];
    const result = checkPickedFiles(files, 2);
    expect(result.ok).toEqual([jpeg("1.jpg"), jpeg("2.jpg")]);
    expect(result.problem).toBe("count");
    expect(PICKED_MESSAGES.count).toBe("Cabem até 4 fotos num momento.");
  });

  test("com quatro já escolhidas, nenhuma entra", () => {
    expect(checkPickedFiles([jpeg("a.jpg")], 4)).toEqual({
      ok: [],
      problem: "count",
    });
  });

  test("sem arquivo, sem problema", () => {
    expect(checkPickedFiles([], 0)).toEqual({ ok: [], problem: null });
  });
});
