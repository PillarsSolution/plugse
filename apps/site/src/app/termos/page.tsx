import type { Metadata } from "next";
import { SITE } from "@/conteudo/site";

export const metadata: Metadata = { title: "Termos de Uso" };

// RASCUNHO para revisão jurídica (issue #43). Não publique em produção sem essa revisão.
export default function Termos() {
  return (
    <article className="site-secao site-texto">
      <p className="site-aviso">Rascunho em revisão jurídica.</p>
      <h1>Termos de Uso do site</h1>
      <p>
        Estes termos valem para o uso deste site institucional. O uso do produto Plugse terá termos
        próprios, apresentados na contratação.
      </p>
      <h2>Lista de espera</h2>
      <p>
        Entrar na lista de espera não garante acesso ao produto nem cria obrigação de contratação
        para nenhuma das partes. O acesso ao piloto é liberado aos poucos, a critério da Plugse.
      </p>
      <h2>Informações do site</h2>
      <p>
        Planos, limites e funcionalidades descritos aqui podem mudar até o lançamento. As condições
        que valem são as da proposta ou do contrato.
      </p>
      <h2>Contato</h2>
      <p>
        <a href={`mailto:${SITE.emailContato}`}>{SITE.emailContato}</a>
      </p>
      <p>{SITE.empresaResponsavel ?? "[DEFINIR: razão social, CNPJ e foro.]"}</p>
    </article>
  );
}
