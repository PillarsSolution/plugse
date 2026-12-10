import { resolveEntitlements } from "@plugse/platform/entitlements";
import { describe, expect, it } from "vitest";
import { registry } from "@/modules";
import {
  canManageJobs,
  CONFIDENTIAL_COMPANY_LABEL,
  DEFAULT_KANBAN_STAGES,
  formatLocationSummary,
  formatSalarySummary,
} from "./catalogo";
import { jobInputFromFormData } from "./formulario";
import { toPublicJob } from "./publica";
import { resolveActiveJobsLimit, validateJobInput } from "./servico";

describe("regras e validação de vaga", () => {
  it("valida todos os campos cadastrais da vaga e normaliza valores", () => {
    const data = validateJobInput({
      title: "  Analista Financeiro Júnior  ",
      description: "  Contas a pagar, conciliação bancária e emissão de notas fiscais.  ",
      department: "  Financeiro ",
      city: " Campinas ",
      state: "sp",
      workMode: "HYBRID",
      regime: "CLT",
      schedule: "INTEGRAL",
      salaryMin: 3200,
      salaryMax: 4000,
      showSalary: false,
      benefits: ["Vale-refeição", "Plano de saúde", "Vale-refeição", "  "],
      isConfidential: true,
      screeningQuestions: [
        { id: "q-1", pergunta: " Tem experiência com conciliação bancária? ", tipo: "sim_nao" },
        { id: "q-2", pergunta: "   ", tipo: "texto_curto" },
      ],
    });

    expect(data).toEqual({
      title: "Analista Financeiro Júnior",
      description: "Contas a pagar, conciliação bancária e emissão de notas fiscais.",
      department: "Financeiro",
      city: "Campinas",
      state: "SP",
      workMode: "HYBRID",
      regime: "CLT",
      schedule: "INTEGRAL",
      salaryMin: 3200,
      salaryMax: 4000,
      showSalary: false,
      benefits: ["Vale-refeição", "Plano de saúde"],
      isConfidential: true,
      screeningQuestions: [
        { id: "q-1", pergunta: "Tem experiência com conciliação bancária?", tipo: "sim_nao" },
      ],
    });
  });

  it("rejeita título curto, descrição curta, UF inválida e faixa salarial invertida", () => {
    expect(() => validateJobInput({ title: "Oi", description: "Descrição válida aqui" })).toThrow(
      /título/i,
    );
    expect(() => validateJobInput({ title: "Vendedor", description: "Curta" })).toThrow(
      /Descreva a vaga/i,
    );
    expect(() =>
      validateJobInput({
        title: "Vendedor",
        description: "Atendimento consultivo em loja física.",
        state: "XX",
      }),
    ).toThrow(/UF válida/i);
    expect(() =>
      validateJobInput({
        title: "Vendedor",
        description: "Atendimento consultivo em loja física.",
        salaryMin: 5000,
        salaryMax: 3000,
      }),
    ).toThrow(/salário mínimo não pode ser maior/i);
  });

  it("converte FormData do formulário com opção de ocultar salário e perguntas rápidas", () => {
    const fd = new FormData();
    fd.set("title", "Pessoa Desenvolvedora");
    fd.set("description", "Desenvolvimento web com TypeScript e React.");
    fd.set("workMode", "REMOTE");
    fd.set("regime", "PJ");
    fd.set("schedule", "INTEGRAL");
    fd.set("salaryMin", "8000");
    fd.set("salaryMax", "10000");
    fd.set("hideSalary", "on");
    fd.set("isConfidential", "on");
    fd.append("benefits", "Auxílio home office");
    fd.append("benefits", "Horário flexível");
    fd.set(
      "screeningQuestions",
      JSON.stringify([{ id: "q-1", pergunta: "Anos com TypeScript?", tipo: "numero" }]),
    );

    const parsed = jobInputFromFormData(fd);
    expect(parsed.showSalary).toBe(false);
    expect(parsed.isConfidential).toBe(true);
    expect(parsed.benefits).toEqual(["Auxílio home office", "Horário flexível"]);
    expect(parsed.screeningQuestions).toEqual([
      { id: "q-1", pergunta: "Anos com TypeScript?", tipo: "numero" },
    ]);
  });

  it("mantém as 6 etapas padrão do Kanban na ordem esperada", () => {
    expect(DEFAULT_KANBAN_STAGES.map((s) => s.type)).toEqual([
      "APPLIED",
      "SCREENING",
      "INTERVIEW",
      "OFFER",
      "HIRED",
      "REJECTED",
    ]);
  });

  it("permite gerenciar vagas para Owner, Admin e Recruiter", () => {
    expect(canManageJobs("OWNER")).toBe(true);
    expect(canManageJobs("ADMIN")).toBe(true);
    expect(canManageJobs("RECRUITER")).toBe(true);
    expect(canManageJobs("HIRING_MANAGER")).toBe(false);
  });

  it("calcula o limite de vagas ativas a partir dos direitos efetivos do plano e exceções", () => {
    const start = resolveEntitlements({
      registry,
      organizationId: "org-1",
      plan: "START",
      planRows: [{ moduleKey: "core", enabled: true, limits: { vagasAtivas: 1 } }],
      overrides: [],
    });
    expect(resolveActiveJobsLimit(start)).toBe(1);

    const proIa = resolveEntitlements({
      registry,
      organizationId: "org-1",
      plan: "PRO_IA",
      planRows: [{ moduleKey: "core", enabled: true, limits: { vagasAtivas: null } }],
      overrides: [],
    });
    expect(resolveActiveJobsLimit(proIa)).toBeNull();

    const override = resolveEntitlements({
      registry,
      organizationId: "org-1",
      plan: "START",
      planRows: [{ moduleKey: "core", enabled: true, limits: { vagasAtivas: 1 } }],
      overrides: [
        { moduleKey: "core", enabled: true, limits: { vagasAtivas: 10 }, expiresAt: null },
      ],
    });
    expect(resolveActiveJobsLimit(override)).toBe(10);

    const unconfigured = resolveEntitlements({
      registry,
      organizationId: "org-1",
      plan: "START",
      planRows: [],
      overrides: [],
    });
    expect(resolveActiveJobsLimit(unconfigured)).toBe(0);
  });

  it("vaga confidencial oculta nome e logo da empresa na projeção pública (e salário oculto)", () => {
    const company = {
      name: "Padaria Estrela Ltda",
      logoUrl: "https://cdn.exemplo.com/logos/padaria-estrela.png",
    };
    const baseJob = {
      id: "job-1",
      slug: "gerente-de-loja",
      shortCode: "k9x4m2p8",
      title: "Gerente de Loja",
      description: "Gestão da operação diária e equipe de atendimento.",
      department: "Operações",
      city: "Belo Horizonte",
      state: "MG",
      workMode: "ON_SITE" as const,
      regime: "CLT" as const,
      schedule: "INTEGRAL" as const,
      salaryMin: 4500,
      salaryMax: 5500,
      showSalary: false,
      benefits: ["Vale-transporte"],
      isConfidential: true,
      screeningQuestions: [{ id: "q-1", pergunta: "Experiência em liderança?", tipo: "sim_nao" }],
      publishedAt: new Date("2026-12-10T12:00:00Z"),
    };

    const confidentialView = toPublicJob(baseJob, company);
    expect(confidentialView.company).toEqual({
      name: null,
      logoUrl: null,
      displayName: CONFIDENTIAL_COMPANY_LABEL,
      isConfidential: true,
    });
    expect(confidentialView.salaryMin).toBeNull();
    expect(confidentialView.salaryMax).toBeNull();
    expect(JSON.stringify(confidentialView)).not.toContain("Padaria Estrela");
    expect(JSON.stringify(confidentialView)).not.toContain("padaria-estrela.png");

    const openView = toPublicJob({ ...baseJob, isConfidential: false, showSalary: true }, company);
    expect(openView.company).toEqual({
      name: "Padaria Estrela Ltda",
      logoUrl: "https://cdn.exemplo.com/logos/padaria-estrela.png",
      displayName: "Padaria Estrela Ltda",
      isConfidential: false,
    });
    expect(openView.salaryMin).toBe(4500);
    expect(openView.salaryMax).toBe(5500);
  });

  it("formata resumo de local e faixa salarial para painel e visão pública", () => {
    expect(formatLocationSummary("Campinas", "SP", "HYBRID")).toBe("Campinas, SP · Híbrido");
    expect(formatLocationSummary(null, null, "REMOTE")).toBe("Remoto");
    expect(formatSalarySummary(2000, 2500, false)).toBe("Salário a combinar");
    expect(formatSalarySummary(2000, 2500, false, { internalView: true })).toMatch(/\(oculto\)$/);
  });
});
