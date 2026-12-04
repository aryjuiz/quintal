import type { Metadata } from "next";
import Locadora from "components/prototipos/locadora/Locadora";
import { bebas, caveat } from "components/prototipos/fontes";

export const metadata: Metadata = {
  title: "Locadora · protótipo · Quintal",
  robots: { index: false, follow: false },
};

export default function LocadoraPrototipo() {
  return (
    <div className={`${bebas.variable} ${caveat.variable}`}>
      <Locadora />
    </div>
  );
}
