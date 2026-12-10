"use client";

import { Biblioteca } from "../biblioteca/Biblioteca";
import { Discoteca } from "../discoteca/Discoteca";
import { Locadora } from "../locadora/Locadora";
import type { ShelfObject } from "../tipos";
import { Cena, useLuz } from "./Cena";
import type { Luz } from "./luzes";
import {
  Abajur,
  CaixaDeSom,
  Fone,
  Globo,
  Letreiro,
  Pipoca,
  Planta,
  Plaquinha,
  Vela,
  Xicara,
} from "./Objetos";

type Inicio = { luzInicial?: Luz; nivelInicial?: number };

/*
 * Onde cada objeto fica: poucos e sempre nos mesmos lugares, para a estante
 * parecer arrumada por alguém e não sorteada.
 */

/** O abajur, ou a vela quando a luz é de vela. */
function LuzDaMesa() {
  const { luz } = useLuz();
  return luz === "vela" ? <Vela /> : <Abajur />;
}

export function BibliotecaViva({
  books,
  ...inicio
}: { books: ShelfObject[] } & Inicio) {
  return (
    <Cena comodo="livro" {...inicio}>
      {() => (
        <Biblioteca
          books={books}
          entre={(n, prateleira, total) => {
            // A luz fica na primeira prateleira com três livros ou mais.
            if (total >= 3 && n === 1) return <LuzDaMesa />;
            if (n !== total - 1) return null;
            return prateleira % 2 === 0 ? <Planta /> : <Xicara />;
          }}
        />
      )}
    </Cena>
  );
}

export function LocadoraViva({
  films,
  ...inicio
}: { films: ShelfObject[] } & Inicio) {
  return (
    <Cena comodo="filme" decoracao={<Letreiro />} {...inicio}>
      {() => (
        <Locadora
          films={films}
          entre={(n, corredor, total) => {
            if (corredor === 0 && n === total - 1) return <Pipoca />;
            if (corredor === 1 && n === Math.min(1, total - 1)) {
              return <Plaquinha />;
            }
            return null;
          }}
        />
      )}
    </Cena>
  );
}

export function DiscotecaViva({
  discs,
  ...inicio
}: { discs: ShelfObject[] } & Inicio) {
  return (
    <Cena comodo="disco" decoracao={<Globo />} {...inicio}>
      {(aoTocar) => (
        <Discoteca
          discs={discs}
          aoTocar={aoTocar}
          entre={(n, _grupo, total) => {
            if (n === 2) return <CaixaDeSom />;
            if (n === total - 1) return <Fone />;
            return null;
          }}
        />
      )}
    </Cena>
  );
}
