import type { Metadata } from "next";
import Varal from "components/prototipos/varal/Varal";
import { ComodoPagina } from "components/prototipos/compartilhado/ComodoPagina";

export const metadata: Metadata = {
  title: "Varal (protótipo), Quintal",
  robots: { index: false, follow: false },
};

export default function VaralPrototipo() {
  return (
    <ComodoPagina comodo="foto">
      <Varal />
    </ComodoPagina>
  );
}
