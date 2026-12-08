import type { Metadata } from "next";
import { Cabecalho } from "components/comodos/Cabecalho";
import { Discoteca } from "components/comodos/discoteca/Discoteca";
import { RoomFoot } from "components/prototipos/compartilhado/Chrome";
import { ComodoPagina } from "components/prototipos/compartilhado/ComodoPagina";
import { discos } from "components/prototipos/estantes";

export const metadata: Metadata = {
  title: "Discoteca (protótipo) · Quintal",
  robots: { index: false, follow: false },
};

/** A Discoteca de verdade, com dados fixos e sem sessão. */
export default function DiscotecaPrototipo() {
  return (
    <ComodoPagina comodo="disco">
      <main>
        <Cabecalho
          title="Discoteca"
          phrase="Os discos dos seus registros. Toque num para pôr na vitrola."
        />
        <Discoteca discs={discos} />
        <RoomFoot
          end="Fim da Discoteca. Escolha outro lado."
          credit="Capas: iTunes Search API (Apple)."
        />
      </main>
    </ComodoPagina>
  );
}
