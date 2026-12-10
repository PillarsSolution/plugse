// Erros de regra da equipe. A mensagem é mostrada ao usuário; não inclui dados pessoais.

export type TeamErrorCode =
  | "FORBIDDEN"
  | "ALREADY_HAS_ORGANIZATION"
  | "SLUG_TAKEN"
  | "INVALID_INPUT"
  | "ALREADY_MEMBER"
  | "INVITATION_NOT_FOUND"
  | "INVITATION_EXPIRED"
  | "INVITATION_USED"
  | "INVITATION_REVOKED"
  | "INVITATION_EMAIL_MISMATCH"
  | "MEMBER_NOT_FOUND";

const MESSAGES: Record<TeamErrorCode, string> = {
  FORBIDDEN: "Seu papel na empresa não permite esta ação.",
  ALREADY_HAS_ORGANIZATION: "Você já faz parte de uma empresa no Plugse.",
  SLUG_TAKEN: "Este endereço já está em uso. Escolha outro.",
  INVALID_INPUT: "Confira os dados informados.",
  ALREADY_MEMBER: "Esta pessoa já faz parte da equipe.",
  INVITATION_NOT_FOUND: "Convite não encontrado. Peça um novo convite a quem convidou você.",
  INVITATION_EXPIRED: "Este convite expirou. Peça um novo convite a quem convidou você.",
  INVITATION_USED: "Este convite já foi usado.",
  INVITATION_REVOKED: "Este convite foi cancelado. Peça um novo convite a quem convidou você.",
  INVITATION_EMAIL_MISMATCH:
    "Este convite foi enviado para outro e-mail. Saia e entre com o e-mail convidado.",
  MEMBER_NOT_FOUND: "Pessoa não encontrada na equipe.",
};

export class TeamError extends Error {
  constructor(
    readonly code: TeamErrorCode,
    message: string = MESSAGES[code],
  ) {
    super(message);
    this.name = "TeamError";
  }
}
