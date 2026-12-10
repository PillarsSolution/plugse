import "@plugse/ui/styles.css";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";

// As variáveis --pl-font-* alimentam --font-display e --font-sans do tokens.css.
const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--pl-font-display",
  display: "swap",
});
const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--pl-font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Plugse",
  description: "ATS com IA para PMEs brasileiras e consultorias de RH.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="light" className={`${display.variable} ${sans.variable}`}>
      <body className="pl">{children}</body>
    </html>
  );
}
