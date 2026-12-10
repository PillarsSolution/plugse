// Regras de papéis da equipe (issue #6). Funções puras: valem para servidor e interface.
// Hiring Manager existe no banco, mas só entra na F3.

export type Role = "OWNER" | "ADMIN" | "RECRUITER" | "HIRING_MANAGER";

/** Papéis que podem ser dados por convite ou troca de papel no piloto. */
export const ASSIGNABLE_ROLES = ["ADMIN", "RECRUITER"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  RECRUITER: "Recrutador",
  HIRING_MANAGER: "Gestor da vaga",
};

export function isAssignableRole(value: unknown): value is AssignableRole {
  return typeof value === "string" && (ASSIGNABLE_ROLES as readonly string[]).includes(value);
}

/** Quem pode convidar quem: Proprietário e Administrador convidam Administradores e Recrutadores. */
export function canInvite(actor: Role, invited: Role): boolean {
  if (!isAssignableRole(invited)) return false;
  return actor === "OWNER" || actor === "ADMIN";
}

/** Reenviar e cancelar convites: Proprietário e Administrador. */
export function canManageInvitations(actor: Role): boolean {
  return actor === "OWNER" || actor === "ADMIN";
}

/** Só o Proprietário troca papéis, e nunca o do próprio Proprietário. */
export function canChangeRole(actor: Role, target: Role, next: Role): boolean {
  return actor === "OWNER" && target !== "OWNER" && isAssignableRole(next);
}

/**
 * Remover alguém da equipe: o Proprietário remove qualquer pessoa menos a si mesmo;
 * o Administrador remove só Recrutadores. Ninguém remove o Proprietário.
 */
export function canRemoveMember(actor: Role, target: Role, isSelf: boolean): boolean {
  if (isSelf || target === "OWNER") return false;
  if (actor === "OWNER") return true;
  return actor === "ADMIN" && target === "RECRUITER";
}

/** Dados da empresa (nome, CNPJ, logo): Proprietário e Administrador. */
export function canUpdateOrganization(actor: Role): boolean {
  return actor === "OWNER" || actor === "ADMIN";
}
