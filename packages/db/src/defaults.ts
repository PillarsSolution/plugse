import type { StageType } from "./generated/prisma/enums";

/** Etapas padrão do Kanban criadas com toda vaga nova (M4). */
export const DEFAULT_PIPELINE_STAGES: ReadonlyArray<{ name: string; type: StageType }> = [
  { name: "Inscritos", type: "APPLIED" },
  { name: "Triagem", type: "SCREENING" },
  { name: "Entrevista", type: "INTERVIEW" },
  { name: "Proposta", type: "OFFER" },
  { name: "Contratado", type: "HIRED" },
  { name: "Reprovado", type: "REJECTED" },
];

/** Prazo padrão de retenção dos dados do candidato (LGPD), em meses. */
export const LGPD_RETENTION_MONTHS = 24;

export function lgpdExpiry(from: Date = new Date()): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + LGPD_RETENTION_MONTHS);
  return d;
}
