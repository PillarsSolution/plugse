// Erros de regra do módulo de vagas. Mensagens em pt-BR, sem dados pessoais.

export type JobErrorCode =
  | "FORBIDDEN"
  | "INVALID_INPUT"
  | "JOB_NOT_FOUND"
  | "JOB_CLOSED"
  | "INVALID_STATUS_TRANSITION"
  | "ACTIVE_JOBS_LIMIT_REACHED";

const MESSAGES: Record<JobErrorCode, string> = {
  FORBIDDEN: "Seu papel na empresa não permite gerenciar vagas.",
  INVALID_INPUT: "Confira os dados informados para a vaga.",
  JOB_NOT_FOUND: "Vaga não encontrada.",
  JOB_CLOSED: "Esta vaga já foi encerrada e não pode mais ser alterada.",
  INVALID_STATUS_TRANSITION: "Esta mudança de status não é permitida para a vaga.",
  ACTIVE_JOBS_LIMIT_REACHED:
    "Sua empresa atingiu o limite de vagas publicadas do plano atual. Pause ou encerre outra vaga para publicar esta.",
};

export class JobError extends Error {
  constructor(
    readonly code: JobErrorCode,
    message: string = MESSAGES[code],
  ) {
    super(message);
    this.name = "JobError";
  }
}

export function activeJobsLimitMessage(limit: number): string {
  if (limit <= 0) {
    return "Seu plano atual não permite publicar vagas no momento.";
  }
  const noun = limit === 1 ? "1 vaga publicada" : `${limit} vagas publicadas`;
  return `Sua empresa atingiu o limite de ${noun} do plano atual. Pause ou encerre outra vaga para publicar esta.`;
}
