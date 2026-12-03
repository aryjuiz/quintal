import type { Metadata } from "next";
import Comodos from "components/prototipos/comodos/Comodos";

export const metadata: Metadata = {
  title: "Cômodos · protótipo · Quintal",
  robots: { index: false, follow: false },
};

export default function ComodosPrototipo() {
  return <Comodos />;
}
