import "@plugse/ui/styles.css";
import "./site.css";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { Cabecalho, Rodape } from "@/components/estrutura";
import { SITE } from "@/conteudo/site";
import { sitePodeSerIndexado } from "@/lib/ambiente";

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
  metadataBase: new URL(SITE.url),
  title: { default: SITE.tituloSeo, template: "%s | Plugse" },
  description: SITE.descricaoSeo,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: SITE.nome,
    title: SITE.tituloSeo,
    description: SITE.descricaoSeo,
    images: ["/tela-vaga-com-candidatos.png"],
  },
  robots: sitePodeSerIndexado() ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="light" className={`${display.variable} ${sans.variable}`}>
      <body className="pl site">
        <a href="#conteudo" className="site-pular">
          Pular para o conteúdo
        </a>
        <Cabecalho />
        <main id="conteudo">{children}</main>
        <Rodape />
      </body>
    </html>
  );
}
