import type { Metadata } from "next";
import { Cabecalho } from "components/comodos/Cabecalho";
import { Biblioteca } from "components/comodos/biblioteca/Biblioteca";
import { RoomFoot } from "components/prototipos/compartilhado/Chrome";
import { ComodoPagina } from "components/prototipos/compartilhado/ComodoPagina";
import { livros } from "components/prototipos/estantes";

export const metadata: Metadata = {
  title: "Biblioteca (protótipo) · Quintal",
  robots: { index: false, follow: false },
};

/** A Biblioteca de verdade, com dados fixos e sem sessão. */
export default function BibliotecaPrototipo() {
  return (
    <ComodoPagina comodo="livro">
      <main>
        <Cabecalho
          title="Biblioteca"
          phrase="Os livros dos seus registros, de pé na prateleira."
        />
        <Biblioteca books={livros} />
        <RoomFoot end="Fim da estante." credit="Capas: Open Library." />
      </main>
    </ComodoPagina>
  );
}
