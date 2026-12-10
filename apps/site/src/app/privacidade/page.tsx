import type { Metadata } from "next";
import { SITE } from "@/conteudo/site";

export const metadata: Metadata = { title: "Política de Privacidade" };

// RASCUNHO para revisão jurídica (issue #43). Não publique em produção sem essa revisão.
export default function Privacidade() {
  return (
    <article className="site-secao site-texto">
      <p className="site-aviso">Rascunho em revisão jurídica.</p>
      <h1>Política de Privacidade do site</h1>
      <p>
        Esta política explica como a Plugse trata os dados pessoais coletados neste site, em
        especial no formulário da lista de espera, conforme a Lei Geral de Proteção de Dados (Lei
        13.709/2018). Ela não cobre o uso do produto Plugse, que tem política própria.
      </p>
      <h2>Quais dados coletamos</h2>
      <p>
        No formulário da lista de espera: nome, e-mail de trabalho, telefone (opcional), nome da
        empresa, se você é empresa ou consultoria, tamanho da empresa, vagas abertas por mês
        (opcional) e plano de interesse (opcional). Para medir visitas, usamos uma ferramenta de
        estatísticas que não usa cookies e não identifica você.
      </p>
      <h2>Para que usamos</h2>
      <p>
        Para falar com você sobre o acesso ao Plugse durante o piloto. A base legal é o seu
        consentimento, dado ao marcar a caixa do formulário.
      </p>
      <h2>Com quem compartilhamos</h2>
      <p>
        Com o provedor que envia nossos e-mails e guarda a lista de contatos (Resend) e com o
        provedor que hospeda o site (Vercel). Não vendemos seus dados.
      </p>
      <h2>Por quanto tempo guardamos</h2>
      <p>[DEFINIR: prazo de guarda dos contatos da lista de espera.]</p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir acesso, correção ou exclusão dos seus dados e retirar o consentimento a
        qualquer momento, escrevendo para{" "}
        <a href={`mailto:privacidade@plugse.com.br`}>privacidade@plugse.com.br</a>.
      </p>
      <h2>Quem é o controlador</h2>
      <p>{SITE.empresaResponsavel ?? "[DEFINIR: razão social e CNPJ.]"}</p>
    </article>
  );
}
