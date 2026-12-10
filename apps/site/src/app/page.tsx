import { buttonClass } from "@plugse/ui";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { FormularioListaEspera } from "@/components/formulario-lista-espera";
import {
  COMO_FUNCIONA,
  CONFIANCA,
  CTA_PRINCIPAL,
  HERO,
  LISTA_ESPERA,
  PARA_QUEM,
  PERGUNTAS,
  PLANOS,
  PROBLEMA,
} from "@/conteudo/site";

// Modelo estrutural (issue #43): seções, textos e lista de espera. O visual fica com a equipe de design.
export default function Home() {
  return (
    <>
      <section className="site-secao site-hero" aria-labelledby="hero-titulo">
        <div>
          <h1 id="hero-titulo">{HERO.titulo}</h1>
          <p>{HERO.subtitulo}</p>
          <div className="site-acoes">
            <Link href="#lista-de-espera" className={buttonClass()}>
              {CTA_PRINCIPAL}
            </Link>
            <Link href="#como-funciona" className={buttonClass({ variant: "ghost" })}>
              {HERO.linkSecundario}
            </Link>
          </div>
        </div>
        <Image
          src="/tela-vaga-com-candidatos.png"
          alt={HERO.imagemAlt}
          width={1440}
          height={900}
          priority
        />
      </section>

      <section className="site-secao" aria-labelledby="problema-titulo">
        <h2 id="problema-titulo">{PROBLEMA.titulo}</h2>
        <p>{PROBLEMA.texto}</p>
      </section>

      <section id="como-funciona" className="site-secao" aria-labelledby="como-titulo">
        <h2 id="como-titulo">{COMO_FUNCIONA.titulo}</h2>
        <ol className="site-grade">
          {COMO_FUNCIONA.passos.map((p) => (
            <li key={p.titulo}>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="para-quem" className="site-secao" aria-labelledby="para-quem-titulo">
        <h2 id="para-quem-titulo">{PARA_QUEM.titulo}</h2>
        <ul className="site-grade">
          {PARA_QUEM.publicos.map((p) => (
            <li key={p.titulo}>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="site-secao" aria-labelledby="confianca-titulo">
        <h2 id="confianca-titulo">{CONFIANCA.titulo}</h2>
        <ul className="site-grade">
          {CONFIANCA.itens.map((i) => (
            <li key={i.titulo}>
              <h3>{i.titulo}</h3>
              <p>{i.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="planos" className="site-secao" aria-labelledby="planos-titulo">
        <h2 id="planos-titulo">{PLANOS.titulo}</h2>
        <p>{PLANOS.texto}</p>
        <ul className="site-grade">
          {PLANOS.lista.map((p) => (
            <li key={p.chave} data-plano={p.chave}>
              <h3>{p.nome}</h3>
              <p>{p.paraQuem}</p>
              <p className="site-preco">{PLANOS.mostrarPrecos ? p.preco : PLANOS.precoOculto}</p>
              <ul>
                <li>{p.vagasAtivas}</li>
                <li>{p.triagens}</li>
                <li>
                  {p.retornoAutomatico
                    ? "Retorno automático por e-mail"
                    : "Retorno por e-mail feito à mão"}
                </li>
              </ul>
              <Link
                href={`?plano=${p.chave}#lista-de-espera`}
                className={buttonClass({ variant: "secondary" })}
                scroll={false}
              >
                {CTA_PRINCIPAL}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="lista-de-espera" className="site-secao" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">{LISTA_ESPERA.titulo}</h2>
        <p>{LISTA_ESPERA.texto}</p>
        <Suspense>
          <FormularioListaEspera />
        </Suspense>
      </section>

      <section id="perguntas" className="site-secao" aria-labelledby="perguntas-titulo">
        <h2 id="perguntas-titulo">Perguntas frequentes</h2>
        {PERGUNTAS.map((q) => (
          <details key={q.pergunta}>
            <summary>{q.pergunta}</summary>
            <p>{q.resposta}</p>
          </details>
        ))}
      </section>
    </>
  );
}
