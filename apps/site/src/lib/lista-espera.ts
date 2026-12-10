// Lista de espera do site (issue #43): validação e envio, sem dependência do Next.
// Regra do AGENTS.md: nome, e-mail, telefone e empresa nunca vão para logs nem para mensagens de erro.
import { EMAIL_CONFIRMACAO, OPCOES, PLANOS, type ChavePlano } from "@/conteudo/site";

export interface Inscricao {
  nome: string;
  email: string;
  telefone: string | null;
  empresa: string;
  perfil: string;
  tamanho: string;
  vagasPorMes: string | null;
  plano: ChavePlano | null;
}

export type ResultadoValidacao =
  | { ok: true; dados: Inscricao }
  | { ok: false; erros: Partial<Record<keyof Inscricao | "consentimento", string>> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const valores = (lista: readonly { valor: string }[]) => lista.map((o) => o.valor);
const PLANOS_VALIDOS = PLANOS.lista.map((p) => p.chave) as string[];

function texto(form: FormData, campo: string, max = 200): string {
  const v = form.get(campo);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function validarInscricao(form: FormData): ResultadoValidacao {
  const erros: Extract<ResultadoValidacao, { ok: false }>["erros"] = {};
  const nome = texto(form, "nome", 120);
  const email = texto(form, "email", 254).toLowerCase();
  const telefone = texto(form, "telefone", 30);
  const empresa = texto(form, "empresa", 160);
  const perfil = texto(form, "perfil");
  const tamanho = texto(form, "tamanho");
  const vagasPorMes = texto(form, "vagasPorMes");
  const plano = texto(form, "plano");

  if (nome.length < 2) erros.nome = "Informe seu nome.";
  if (!EMAIL.test(email)) erros.email = "Informe um e-mail válido.";
  if (telefone && telefone.replace(/\D/g, "").length < 10)
    erros.telefone = "Informe o telefone com DDD, ou deixe em branco.";
  if (empresa.length < 2) erros.empresa = "Informe o nome da empresa.";
  if (!valores(OPCOES.perfil).includes(perfil)) erros.perfil = "Escolha uma opção.";
  if (!valores(OPCOES.tamanho).includes(tamanho)) erros.tamanho = "Escolha o tamanho da empresa.";
  if (vagasPorMes && !valores(OPCOES.vagasPorMes).includes(vagasPorMes))
    erros.vagasPorMes = "Escolha uma opção.";
  if (form.get("consentimento") !== "on")
    erros.consentimento = "Para continuar, aceite o uso dos dados para contato.";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    dados: {
      nome,
      email,
      telefone: telefone || null,
      empresa,
      perfil,
      tamanho,
      vagasPorMes: vagasPorMes || null,
      plano: PLANOS_VALIDOS.includes(plano) ? (plano as ChavePlano) : null,
    },
  };
}

/** O que o envio precisa do provedor de e-mail (Resend). Separado para testar sem rede. */
export interface ProvedorEmail {
  adicionarContato(c: { email: string; nome: string; segmentoId: string }): Promise<void>;
  enviar(m: { de: string; para: string; assunto: string; texto: string }): Promise<void>;
}

export interface ConfigListaEspera {
  segmentoId: string;
  remetente: string;
  avisoPara: string | null;
}

type Env = Record<string, string | undefined>;

/** Sem chave e segmento (local e preview), a lista de espera não envia nada. */
export function configListaEspera(env: Env = process.env): ConfigListaEspera | null {
  const segmentoId = env.RESEND_SEGMENT_LISTA_ESPERA?.trim();
  if (!env.RESEND_API_KEY?.trim() || !segmentoId) return null;
  return {
    segmentoId,
    remetente: env.SITE_EMAIL_FROM?.trim() || "Plugse <ola@plugse.com.br>",
    avisoPara: env.LISTA_ESPERA_AVISO_PARA?.trim() || null,
  };
}

const rotulo = (lista: readonly { valor: string; rotulo: string }[], valor: string | null) =>
  lista.find((o) => o.valor === valor)?.rotulo ?? "não informado";

export function textoAviso(d: Inscricao): string {
  const plano = PLANOS.lista.find((p) => p.chave === d.plano)?.nome ?? "não escolhido";
  return [
    "Nova inscrição na lista de espera do site.",
    "",
    `Nome: ${d.nome}`,
    `E-mail: ${d.email}`,
    `Telefone: ${d.telefone ?? "não informado"}`,
    `Empresa: ${d.empresa}`,
    `Perfil: ${rotulo(OPCOES.perfil, d.perfil)}`,
    `Tamanho: ${rotulo(OPCOES.tamanho, d.tamanho)}`,
    `Vagas por mês: ${rotulo(OPCOES.vagasPorMes, d.vagasPorMes)}`,
    `Plano de interesse: ${plano}`,
  ].join("\n");
}

/**
 * Registra a inscrição: contato no segmento, confirmação para a pessoa e aviso interno.
 * O contato é o passo que importa; se a confirmação ou o aviso falharem, a inscrição vale.
 */
export async function registrarInscricao(
  dados: Inscricao,
  config: ConfigListaEspera | null,
  provedor: ProvedorEmail | null,
): Promise<{ enviado: boolean }> {
  if (!config || !provedor) return { enviado: false };

  await provedor.adicionarContato({
    email: dados.email,
    nome: dados.nome,
    segmentoId: config.segmentoId,
  });

  const primeiroNome = dados.nome.split(/\s+/)[0] ?? dados.nome;
  const envios = [
    provedor.enviar({
      de: config.remetente,
      para: dados.email,
      assunto: EMAIL_CONFIRMACAO.assunto,
      texto: EMAIL_CONFIRMACAO.texto(primeiroNome),
    }),
  ];
  if (config.avisoPara) {
    envios.push(
      provedor.enviar({
        de: config.remetente,
        para: config.avisoPara,
        assunto: "Lista de espera: nova inscrição",
        texto: textoAviso(dados),
      }),
    );
  }
  const resultados = await Promise.allSettled(envios);
  for (const r of resultados) {
    // Só o tipo do erro: a mensagem do provedor pode conter o endereço.
    if (r.status === "rejected")
      console.error("lista-espera: falha ao enviar e-mail", r.reason?.name);
  }
  return { enviado: true };
}
