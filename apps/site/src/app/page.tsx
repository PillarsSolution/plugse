import { buttonClass } from "@plugse/ui";
import Image from "next/image";
import Link from "next/link";
import { CandidaturaCelular } from "@/components/candidatura-celular";
import { FormularioListaEspera } from "@/components/formulario-lista-espera";
import { Mundo } from "@/components/mundo";
import { MUNDO } from "@/conteudo/mundo";
import {
  CANDIDATOS,
  COMO_FUNCIONA,
  HERO,
  CONFIANCA,
  LISTA_ESPERA,
  PARA_QUEM,
  PERGUNTAS,
  PLANOS,
  PROBLEMA,
} from "@/conteudo/site";

export default function Home() {
  return (
    <>
      <div id={MUNDO.pronto ? "como-funciona" : undefined}>
        <Mundo />
      </div>

      <section className="bloco bloco--problema" aria-labelledby="problema-titulo">
        <h2 id="problema-titulo">{PROBLEMA.titulo}</h2>
        <p>{PROBLEMA.texto}</p>
      </section>

      {!MUNDO.pronto && (
        <section id="como-funciona" className="bloco" aria-labelledby="como-titulo">
          <h2 id="como-titulo">{COMO_FUNCIONA.titulo}</h2>
          <ol className="passos">
            {COMO_FUNCIONA.passos.map((p) => (
              <li key={p.titulo}>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
          <figure className="tela">
            <Image
              src="/tela-vaga-com-candidatos.png"
              alt={HERO.imagemAlt}
              width={1440}
              height={900}
              sizes="(max-width: 1180px) 100vw, 1180px"
            />
            <figcaption>
              Cada candidato com a nota e o motivo: pontos fortes, lacunas e o que perguntar.
            </figcaption>
          </figure>
        </section>
      )}

      <section id="para-quem" className="bloco" aria-labelledby="para-quem-titulo">
        <h2 id="para-quem-titulo">{PARA_QUEM.titulo}</h2>
        <div className="publicos">
          {PARA_QUEM.publicos.map((p) => (
            <div key={p.titulo} className="publico">
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="candidatos" className="candidatos" aria-labelledby="candidatos-titulo">
        <div className="candidatos__texto">
          <h2 id="candidatos-titulo">{CANDIDATOS.titulo}</h2>
          <p className="candidatos__intro">{CANDIDATOS.texto}</p>
          <dl className="candidatos__itens">
            {CANDIDATOS.itens.map((i) => (
              <div key={i.titulo}>
                <dt>{i.titulo}</dt>
                <dd>{i.texto}</dd>
              </div>
            ))}
          </dl>
        </div>
        <CandidaturaCelular />
      </section>

      <section className="bloco bloco--confianca" aria-labelledby="confianca-titulo">
        <h2 id="confianca-titulo">{CONFIANCA.titulo}</h2>
        <dl className="garantias">
          {CONFIANCA.itens.map((i) => (
            <div key={i.titulo}>
              <dt>{i.titulo}</dt>
              <dd>{i.texto}</dd>
            </div>
          ))}
        </dl>
      </section>

      {PLANOS.mostrarSecao && (
        <section id="planos" className="bloco" aria-labelledby="planos-titulo">
          <h2 id="planos-titulo">{PLANOS.titulo}</h2>
          <p className="bloco__intro">{PLANOS.texto}</p>
          <div className="planos" role="region" aria-label="Comparação dos planos" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <td />
                  {PLANOS.lista.map((p) => (
                    <th key={p.chave} scope="col" data-plano={p.chave}>
                      <span className="planos__nome">{p.nome}</span>
                      <span className="planos__para">{p.paraQuem}</span>
                      <span className="planos__preco">
                        {PLANOS.mostrarPrecos ? p.preco : PLANOS.precoOculto}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Vagas ativas</th>
                  {PLANOS.lista.map((p) => (
                    <td key={p.chave}>{p.vagasAtivas}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Triagens com IA</th>
                  {PLANOS.lista.map((p) => (
                    <td key={p.chave}>{p.triagens}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Retorno automático por e-mail</th>
                  {PLANOS.lista.map((p) => (
                    <td key={p.chave}>{p.retornoAutomatico ? "Incluído" : "Não incluído"}</td>
                  ))}
                </tr>
                <tr>
                  <td />
                  {PLANOS.lista.map((p) => (
                    <td key={p.chave} data-plano={p.chave}>
                      <Link
                        href={`?plano=${p.chave}#lista-de-espera`}
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                        scroll={false}
                        aria-label={`Entrar na lista de espera com o plano ${p.nome}`}
                      >
                        Escolher {p.nome}
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="planos-lista">
            {PLANOS.lista.map((p) => (
              <li key={p.chave}>
                <h3>{p.nome}</h3>
                <p>{p.paraQuem}</p>
                <p className="planos__preco">
                  {PLANOS.mostrarPrecos ? p.preco : PLANOS.precoOculto}
                </p>
                <ul>
                  <li>{p.vagasAtivas}</li>
                  <li>{p.triagens}</li>
                  <li>
                    Retorno automático por e-mail{p.retornoAutomatico ? "" : ": não incluído"}
                  </li>
                </ul>
                <Link
                  href={`?plano=${p.chave}#lista-de-espera`}
                  className={buttonClass({ variant: "secondary", size: "sm" })}
                  scroll={false}
                >
                  Escolher {p.nome}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="lista-de-espera" className="espera" aria-labelledby="lista-titulo">
        <div className="espera__texto">
          <h2 id="lista-titulo">{LISTA_ESPERA.titulo}</h2>
          <p>{LISTA_ESPERA.texto}</p>
        </div>
        <div className="espera__form">
          <FormularioListaEspera />
        </div>
      </section>

      <section id="perguntas" className="bloco" aria-labelledby="perguntas-titulo">
        <h2 id="perguntas-titulo">Perguntas frequentes</h2>
        <div className="perguntas">
          {PERGUNTAS.map((q) => (
            <details key={q.pergunta}>
              <summary>{q.pergunta}</summary>
              <p>{q.resposta}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
