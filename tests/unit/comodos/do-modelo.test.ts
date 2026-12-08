import { discoDoModelo } from "components/comodos/doModelo";

test("a disc from the model keeps its moment, says when it came in and points to that day", () => {
  const object = discoDoModelo({
    momentId: "00000001-1111-4111-8111-111111111111",
    title: "Clube da Esquina",
    artist: "Milton Nascimento e Lô Borges",
    artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
    // 01:14 em UTC ainda é dia 4 em São Paulo.
    addedAt: new Date("2026-12-05T01:14:00.000Z"),
  });
  expect(object).toEqual({
    id: "00000001-1111-4111-8111-111111111111",
    title: "Clube da Esquina",
    by: "Milton Nascimento e Lô Borges",
    coverUrl: "https://is1-ssl.mzstatic.com/image/thumb/capa/400x400bb.jpg",
    addedLabel: "4 de dezembro de 2026",
    dayHref: "/diario?dia=2026-12-04",
  });
});
