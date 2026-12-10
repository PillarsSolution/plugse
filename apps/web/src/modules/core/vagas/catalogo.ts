// Catálogo, tipos e rótulos do módulo de vagas (M1, issue #12).
// Puro e sem acesso ao banco: seguro para servidor e componentes de cliente.

import type { Role } from "@/modules/core/equipe/papeis";

export const JOB_STATUSES = ["DRAFT", "PUBLISHED", "PAUSED", "CLOSED"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  DRAFT: "Rascunho",
  PUBLISHED: "Publicada",
  PAUSED: "Pausada",
  CLOSED: "Encerrada",
};

export const WORK_MODES = ["ON_SITE", "HYBRID", "REMOTE"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  ON_SITE: "Presencial",
  HYBRID: "Híbrido",
  REMOTE: "Remoto",
};

export const CONTRACT_REGIMES = [
  "CLT",
  "PJ",
  "ESTAGIO",
  "TEMPORARIO",
  "FREELANCER",
  "TRAINEE",
  "AUTONOMO",
  "COOPERADO",
] as const;
export type ContractRegime = (typeof CONTRACT_REGIMES)[number];

export const CONTRACT_REGIME_LABEL: Record<ContractRegime, string> = {
  CLT: "CLT",
  PJ: "PJ",
  ESTAGIO: "Estágio",
  TEMPORARIO: "Temporário",
  FREELANCER: "Freelancer",
  TRAINEE: "Trainee",
  AUTONOMO: "Autônomo",
  COOPERADO: "Cooperado",
};

export const WORK_SCHEDULES = ["INTEGRAL", "PARCIAL"] as const;
export type WorkSchedule = (typeof WORK_SCHEDULES)[number];

export const WORK_SCHEDULE_LABEL: Record<WorkSchedule, string> = {
  INTEGRAL: "Integral",
  PARCIAL: "Parcial",
};

export const BRAZILIAN_STATES = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;
export type BrazilianState = (typeof BRAZILIAN_STATES)[number];

export const DEFAULT_BENEFITS = [
  "Vale-transporte",
  "Vale-refeição",
  "Vale-alimentação",
  "Plano de saúde",
  "Plano odontológico",
  "Seguro de vida",
  "Auxílio home office",
  "Auxílio creche",
  "Academia / bem-estar",
  "PLR ou bônus",
  "Horário flexível",
] as const;

export const SCREENING_QUESTION_TYPES = ["sim_nao", "texto_curto", "numero"] as const;
export type ScreeningQuestionType = (typeof SCREENING_QUESTION_TYPES)[number];

export const SCREENING_QUESTION_TYPE_LABEL: Record<ScreeningQuestionType, string> = {
  sim_nao: "Sim ou não",
  texto_curto: "Resposta curta",
  numero: "Número",
};

export interface ScreeningQuestion {
  id: string;
  pergunta: string;
  tipo: ScreeningQuestionType;
}

export type KanbanStageType =
  "APPLIED" | "SCREENING" | "INTERVIEW" | "OFFER" | "HIRED" | "REJECTED";

/** Etapas padrão do Kanban criadas automaticamente com toda vaga nova (M1 / M4). */
export const DEFAULT_KANBAN_STAGES: ReadonlyArray<{ name: string; type: KanbanStageType }> = [
  { name: "Inscritos", type: "APPLIED" },
  { name: "Triagem", type: "SCREENING" },
  { name: "Entrevista", type: "INTERVIEW" },
  { name: "Proposta", type: "OFFER" },
  { name: "Contratado", type: "HIRED" },
  { name: "Reprovado", type: "REJECTED" },
];

export const CONFIDENTIAL_COMPANY_LABEL = "Empresa confidencial";

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

export const isJobStatus = (v: unknown): v is JobStatus => includes(JOB_STATUSES, v);
export const isWorkMode = (v: unknown): v is WorkMode => includes(WORK_MODES, v);
export const isContractRegime = (v: unknown): v is ContractRegime => includes(CONTRACT_REGIMES, v);
export const isWorkSchedule = (v: unknown): v is WorkSchedule => includes(WORK_SCHEDULES, v);
export const isBrazilianState = (v: unknown): v is BrazilianState => includes(BRAZILIAN_STATES, v);
export const isScreeningQuestionType = (v: unknown): v is ScreeningQuestionType =>
  includes(SCREENING_QUESTION_TYPES, v);

/** Quem pode criar, editar, publicar, pausar e encerrar vagas na empresa. */
export function canManageJobs(role: Role): boolean {
  return role === "OWNER" || role === "ADMIN" || role === "RECRUITER";
}

/** Lê e filtra perguntas rápidas vindas do banco (Json) ou de string JSON do formulário. */
export function parseScreeningQuestions(raw: unknown): ScreeningQuestion[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      list = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  const out: ScreeningQuestion[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const pergunta = typeof rec.pergunta === "string" ? rec.pergunta.trim() : "";
    const tipo = isScreeningQuestionType(rec.tipo) ? rec.tipo : "texto_curto";
    if (!pergunta) continue;
    const rawId = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : `q-${i + 1}`;
    out.push({ id: rawId, pergunta, tipo });
  }
  return out;
}

const brlFmt = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function formatCurrencyBRL(value: number): string {
  return brlFmt.format(value);
}

export function formatSalarySummary(
  salaryMin: number | null,
  salaryMax: number | null,
  showSalary: boolean,
  options?: { internalView?: boolean },
): string {
  if (!showSalary && !options?.internalView) return "Salário a combinar";
  const hasRange = salaryMin !== null || salaryMax !== null;
  if (!hasRange) return "Salário a combinar";
  let label: string;
  if (salaryMin !== null && salaryMax !== null) {
    label =
      salaryMin === salaryMax
        ? formatCurrencyBRL(salaryMin)
        : `${formatCurrencyBRL(salaryMin)} a ${formatCurrencyBRL(salaryMax)}`;
  } else if (salaryMin !== null) {
    label = `A partir de ${formatCurrencyBRL(salaryMin)}`;
  } else {
    label = `Até ${formatCurrencyBRL(salaryMax!)}`;
  }
  return !showSalary && options?.internalView ? `${label} (oculto)` : label;
}

export function formatLocationSummary(
  city: string | null,
  state: string | null,
  workMode: WorkMode,
): string {
  const place = city && state ? `${city}, ${state}` : city || state || null;
  const mode = WORK_MODE_LABEL[workMode];
  if (!place) return mode;
  return `${place} · ${mode}`;
}
