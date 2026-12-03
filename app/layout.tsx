import type { Metadata } from "next";
import { Figtree, Literata } from "next/font/google";
import { cookies } from "next/headers";
import { parseTheme, THEME_COOKIE } from "lib/theme";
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

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Sem escolha, o modo segue o sistema pelo light-dark() dos tokens.
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html
      lang="pt-BR"
      className={`${literata.variable} ${figtree.variable}`}
      data-theme={theme === "system" ? undefined : theme}
    >
      <body>{children}</body>
    </html>
  );
}
