// Erros de regra da candidatura pública (M2, issue #15). Mensagens em pt-BR, sem dados pessoais.

export type ApplicationErrorCode =
  | "INVALID_INPUT"
  | "JOB_NOT_AVAILABLE"
  | "LGPD_CONSENT_REQUIRED"
  | "INVALID_RESUME"
  | "ALREADY_APPLIED"
  | "SPAM_BLOCKED"
  | "RATE_LIMITED";

const MESSAGES: Record<ApplicationErrorCode, string> = {
  INVALID_INPUT: "Confira os dados informados no formulário.",
  JOB_NOT_AVAILABLE: "Esta vaga não está mais recebendo candidaturas.",
  LGPD_CONSENT_REQUIRED:
    "Marque a autorização de uso de dados (LGPD) para concluir sua candidatura.",
  INVALID_RESUME: "Envie seu currículo em arquivo PDF válido de até 5 MB.",
  ALREADY_APPLIED: "Você já enviou sua candidatura para esta vaga.",
  SPAM_BLOCKED: "Não foi possível validar o envio. Recarregue a página e tente novamente.",
  RATE_LIMITED: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.",
};

export class ApplicationError extends Error {
  constructor(
    readonly code: ApplicationErrorCode,
    message: string = MESSAGES[code],
  ) {
    super(message);
    this.name = "ApplicationError";
  }
}
