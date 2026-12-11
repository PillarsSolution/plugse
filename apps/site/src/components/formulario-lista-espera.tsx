"use client";
import { Button, Field } from "@plugse/ui";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { entrarNaListaDeEspera, type EstadoListaEspera } from "@/app/acoes";
import { LISTA_ESPERA, OPCOES, PLANOS } from "@/conteudo/site";

const INICIAL: EstadoListaEspera = { status: "inicial" };

export function FormularioListaEspera() {
  const [estado, acao, enviando] = useActionState(entrarNaListaDeEspera, INICIAL);
  const erros = estado.status === "erro" ? estado.erros : {};

  if (estado.status === "ok") {
    return (
      <p role="status" className="site-sucesso">
        {LISTA_ESPERA.sucesso}
      </p>
    );
  }

  return (
    <form action={acao} className="site-form" noValidate>
      {estado.status === "erro" && (
        <p role="alert" className="site-form__erro">
          {estado.mensagem}
        </p>
      )}
      <Field label="Nome" error={erros.nome}>
        <input name="nome" autoComplete="name" required />
      </Field>
      <Field className="metade" label="E-mail de trabalho" error={erros.email}>
        <input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field className="metade" label="WhatsApp ou telefone (opcional)" error={erros.telefone}>
        <input name="telefone" type="tel" autoComplete="tel" />
      </Field>
      <Field label="Empresa" error={erros.empresa}>
        <input name="empresa" autoComplete="organization" required />
      </Field>
      <fieldset className="site-form__grupo">
        <legend>Você é</legend>
        {OPCOES.perfil.map((o) => (
          <label key={o.valor}>
            <input type="radio" name="perfil" value={o.valor} required /> {o.rotulo}
          </label>
        ))}
        {erros.perfil && <span role="alert">{erros.perfil}</span>}
      </fieldset>
      <Field className="metade" label="Tamanho da empresa" error={erros.tamanho}>
        <select name="tamanho" defaultValue="" required>
          <option value="" disabled>
            Escolha
          </option>
          {OPCOES.tamanho.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      </Field>
      <Field className="metade" label="Vagas abertas por mês (opcional)" error={erros.vagasPorMes}>
        <select name="vagasPorMes" defaultValue="">
          <option value="">Prefiro não dizer</option>
          {OPCOES.vagasPorMes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      </Field>
      {PLANOS.mostrarSecao && (
        <Field label="Plano de interesse (opcional)">
          <Suspense fallback={<SelectPlano valor="" />}>
            <SelectPlanoDaUrl />
          </Suspense>
        </Field>
      )}
      {/* Armadilha para robôs: escondida de pessoas e de leitores de tela. */}
      <input
        type="text"
        name="site"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="site-oculto"
      />
      <label className="site-form__consentimento">
        <input type="checkbox" name="consentimento" required />{" "}
        <span>
          {LISTA_ESPERA.consentimento.antes}{" "}
          <Link href="/privacidade">{LISTA_ESPERA.consentimento.link}</Link>
          {LISTA_ESPERA.consentimento.depois}
        </span>
      </label>
      {erros.consentimento && (
        <span role="alert" className="site-form__erro">
          {erros.consentimento}
        </span>
      )}
      <Button type="submit" disabled={enviando}>
        {enviando ? "Enviando..." : LISTA_ESPERA.botao}
      </Button>
    </form>
  );
}

// Lê ?plano= da URL. Fica isolado num Suspense para o resto do formulário
// ser renderizado no servidor (useSearchParams em página estática só roda no cliente).
function SelectPlanoDaUrl() {
  const plano = useSearchParams().get("plano") ?? "";
  return <SelectPlano valor={plano} key={plano} />;
}

function SelectPlano({ valor }: { valor: string }) {
  return (
    <select name="plano" defaultValue={valor}>
      <option value="">Ainda não sei</option>
      {PLANOS.lista.map((p) => (
        <option key={p.chave} value={p.chave}>
          {p.nome}
        </option>
      ))}
    </select>
  );
}
