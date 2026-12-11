import { afterEach, describe, expect, it, vi } from "vitest";
import {
  configListaEspera,
  registrarInscricao,
  textoAviso,
  validarInscricao,
  type Inscricao,
  type ProvedorEmail,
} from "./lista-espera";

function formulario(campos: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

const VALIDO = {
  nome: "Ana Souza",
  email: "Ana@Empresa.com.br ",
  telefone: "(11) 98888-7777",
  empresa: "Empresa Exemplo",
  perfil: "empresa",
  tamanho: "5-49",
  vagasPorMes: "2-5",
  plano: "essencial",
  consentimento: "on",
};

const DADOS: Inscricao = {
  nome: "Ana Souza",
  email: "ana@empresa.com.br",
  telefone: null,
  empresa: "Empresa Exemplo",
  perfil: "consultoria",
  tamanho: "50-200",
  vagasPorMes: null,
  plano: null,
};

function provedorFalso(): ProvedorEmail & { contatos: unknown[]; emails: { para: string }[] } {
  const contatos: unknown[] = [];
  const emails: { para: string }[] = [];
  return {
    contatos,
    emails,
    adicionarContato: async (c) => void contatos.push(c),
    enviar: async (m) => void emails.push(m),
  };
}

afterEach(() => vi.restoreAllMocks());

describe("validarInscricao", () => {
  it("aceita um formulário completo e normaliza o e-mail", () => {
    const r = validarInscricao(formulario(VALIDO));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.dados.email).toBe("ana@empresa.com.br");
      expect(r.dados.plano).toBe("essencial");
    }
  });

  it("deixa os campos opcionais em branco", () => {
    const r = validarInscricao(formulario({ ...VALIDO, telefone: "", vagasPorMes: "", plano: "" }));
    expect(r.ok && r.dados.telefone === null && r.dados.vagasPorMes === null).toBe(true);
  });

  it("exige consentimento marcado", () => {
    const r = validarInscricao(formulario({ ...VALIDO, consentimento: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.consentimento).toMatch(/aceite/);
  });

  it("aponta cada campo obrigatório que falta, em português", () => {
    const r = validarInscricao(formulario({ consentimento: "on" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.erros).sort()).toEqual(
        ["email", "empresa", "nome", "perfil", "tamanho"].sort(),
      );
    }
  });

  it("recusa e-mail inválido, telefone curto e opções fora da lista", () => {
    const r = validarInscricao(
      formulario({ ...VALIDO, email: "ana@", telefone: "1234", tamanho: "mil", perfil: "x" }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.erros).toMatchObject({
        email: expect.any(String),
        telefone: expect.any(String),
        tamanho: expect.any(String),
        perfil: expect.any(String),
      });
  });

  it("ignora plano desconhecido em vez de recusar", () => {
    const r = validarInscricao(formulario({ ...VALIDO, plano: "ouro" }));
    expect(r.ok && r.dados.plano === null).toBe(true);
  });
});

describe("configListaEspera", () => {
  it("fica desligada sem chave ou sem segmento", () => {
    expect(configListaEspera({})).toBeNull();
    expect(configListaEspera({ RESEND_API_KEY: "re_x" })).toBeNull();
    expect(configListaEspera({ RESEND_SEGMENT_LISTA_ESPERA: "seg" })).toBeNull();
  });

  it("liga com chave e segmento, com remetente padrão", () => {
    expect(
      configListaEspera({ RESEND_API_KEY: "re_x", RESEND_SEGMENT_LISTA_ESPERA: "seg" }),
    ).toEqual({ segmentoId: "seg", remetente: "Plugse <ola@plugse.com.br>", avisoPara: null });
  });
});

describe("registrarInscricao", () => {
  const config = {
    segmentoId: "seg",
    remetente: "Plugse <ola@plugse.com.br>",
    avisoPara: "aviso@exemplo.com",
  };

  it("sem configuração não envia nada", async () => {
    const p = provedorFalso();
    expect(await registrarInscricao(DADOS, null, p)).toEqual({ enviado: false });
    expect(p.contatos).toHaveLength(0);
  });

  it("adiciona o contato ao segmento, confirma para a pessoa e avisa a equipe", async () => {
    const p = provedorFalso();
    expect(await registrarInscricao(DADOS, config, p)).toEqual({ enviado: true });
    expect(p.contatos).toEqual([{ email: DADOS.email, nome: DADOS.nome, segmentoId: "seg" }]);
    expect(p.emails.map((e) => e.para)).toEqual([DADOS.email, "aviso@exemplo.com"]);
  });

  it("falha se o contato não for gravado", async () => {
    const p = { ...provedorFalso(), adicionarContato: async () => Promise.reject(new Error("x")) };
    await expect(registrarInscricao(DADOS, config, p)).rejects.toThrow();
  });

  it("vale a inscrição mesmo se um e-mail falhar, sem pôr dados pessoais no log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const p = { ...provedorFalso(), enviar: async () => Promise.reject(new Error(DADOS.email)) };
    expect(await registrarInscricao(DADOS, config, p)).toEqual({ enviado: true });
    const escrito = JSON.stringify(log.mock.calls);
    expect(escrito).not.toContain(DADOS.email);
    expect(escrito).not.toContain(DADOS.nome);
  });
});

describe("textoAviso", () => {
  it("traduz as opções para os rótulos do formulário", () => {
    const t = textoAviso(DADOS);
    expect(t).toContain("Consultoria de RH");
    expect(t).toContain("50 a 200 funcionários");
    expect(t).toContain("Plano de interesse: não escolhido");
  });
});
