import type { Metadata } from "next";
import { Figtree, Literata } from "next/font/google";
import "design/tokens.css";
import "./globals.css";

const literata = Literata({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-literata",
  style: ["normal", "italic"],
});
const figtree = Figtree({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "Quintal",
  description: "Seu diário de momentos e gostos.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${literata.variable} ${figtree.variable}`}>
      <body>{children}</body>
    </html>
  );
}
