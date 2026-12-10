import "@plugse/ui/styles.css";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { FaixaAmbiente } from "@/components/faixa-ambiente";
import { resolverAmbiente } from "@/lib/ambiente";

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
  // Só a produção pode aparecer em buscadores.
  robots: resolverAmbiente() === "producao" ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const ambiente = resolverAmbiente();
  return (
    <html lang="pt-BR" data-theme="light" className={`${display.variable} ${sans.variable}`}>
      <body className="pl">
        <FaixaAmbiente ambiente={ambiente} />
        {children}
      </body>
    </html>
  );
}
