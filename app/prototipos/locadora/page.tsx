import type { Metadata } from "next";
import { Cabecalho } from "components/comodos/Cabecalho";
import { Locadora } from "components/comodos/locadora/Locadora";
import { RoomFoot } from "components/prototipos/compartilhado/Chrome";
import { ComodoPagina } from "components/prototipos/compartilhado/ComodoPagina";
import { filmes } from "components/prototipos/estantes";

export const metadata: Metadata = {
  title: "Locadora (protótipo) · Quintal",
  robots: { index: false, follow: false },
};

/** A Locadora de verdade, com dados fixos e sem sessão. */
export default function LocadoraPrototipo() {
  return (
    <ComodoPagina comodo="filme">
      <main>
        <Cabecalho
          title="Locadora"
          phrase="Os filmes dos seus registros, por corredor. Toque numa fita para ler o verso."
        />
        <Locadora films={filmes} />
        <RoomFoot
          end="Você chegou ao fim do corredor."
          credit="Pôsteres: Wikipédia, uso restrito a este protótipo."
        />
      </main>
    </ComodoPagina>
  );
}
