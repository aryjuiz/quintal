import type { Metadata } from "next";
import Biblioteca from "components/prototipos/biblioteca/Biblioteca";

export const metadata: Metadata = {
  title: "Biblioteca · protótipo · Quintal",
  robots: { index: false, follow: false },
};

export default function BibliotecaPrototipo() {
  return <Biblioteca />;
}
