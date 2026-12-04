// Molas dos Cômodos: as mesmas da Biblioteca, para tudo ter o mesmo peso.
export const spring = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.9,
} as const;

/** Mais solta: fitas virando, discos saindo da capa, fotos balançando. */
export const springSoft = {
  type: "spring",
  stiffness: 220,
  damping: 22,
  mass: 1,
} as const;
