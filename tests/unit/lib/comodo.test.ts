import { COMODOS, comodoFromSlug } from "lib/comodo";

test("each comodo has its room, route and color token", () => {
  expect(COMODOS.livro).toMatchObject({
    slug: "biblioteca",
    room: "Biblioteca",
    color: "var(--comodo-livro)",
  });
  expect(COMODOS.filme.slug).toBe("locadora");
  expect(COMODOS.disco.color).toBe("var(--comodo-disco)");
  expect(COMODOS.foto.room).toBe("Varal");
});

test("destination reads as a sentence", () => {
  expect(COMODOS.livro.destination("Lidos")).toBe("Na Biblioteca, em Lidos");
  expect(COMODOS.disco.destination()).toBe("Na Discoteca");
  expect(COMODOS.foto.destination("Viagens")).toBe("No Varal, em Viagens");
});

test("slugs map back, unknown is null", () => {
  expect(comodoFromSlug("discoteca")).toBe("disco");
  expect(comodoFromSlug("cozinha")).toBeNull();
});
