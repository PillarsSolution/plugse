import { buttonClass } from "@plugse/ui";
import Link from "next/link";
import { CTA_PRINCIPAL, MENU, SITE } from "@/conteudo/site";

export function Cabecalho() {
  return (
    <header className="site-cabecalho">
      <Link href="/" aria-label="Plugse, página inicial">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG da marca, sem otimização */}
        <img src="/logo-plugse.svg" alt="Plugse" width={180} height={48} />
      </Link>
      <nav aria-label="Principal">
        {MENU.map((item) => (
          <Link key={item.href} href={`/${item.href}`}>
            {item.rotulo}
          </Link>
        ))}
        <Link href="/#lista-de-espera" className={buttonClass({ size: "sm" })}>
          {CTA_PRINCIPAL}
        </Link>
      </nav>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="site-rodape">
      <nav aria-label="Rodapé">
        <Link href="/privacidade">Política de Privacidade</Link>
        <Link href="/termos">Termos de Uso</Link>
        <a href={`mailto:${SITE.emailContato}`}>{SITE.emailContato}</a>
      </nav>
      <p>
        © {new Date().getFullYear()} Plugse
        {SITE.empresaResponsavel ? `. ${SITE.empresaResponsavel}` : ""}
      </p>
    </footer>
  );
}
