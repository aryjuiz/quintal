import type { Metadata } from "next";
import Varal from "components/prototipos/varal/Varal";
import { caveat } from "components/prototipos/fontes";

export const metadata: Metadata = {
  title: "Varal · protótipo · Quintal",
  robots: { index: false, follow: false },
};

export default function VaralPrototipo() {
  return (
    <div className={caveat.variable}>
      <Varal />
    </div>
  );
}
