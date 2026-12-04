import type { Metadata } from "next";
import Discoteca from "components/prototipos/discoteca/Discoteca";

export const metadata: Metadata = {
  title: "Discoteca · protótipo · Quintal",
  robots: { index: false, follow: false },
};

export default function DiscotecaPrototipo() {
  return <Discoteca />;
}
