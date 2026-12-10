import "server-only";
import { getPrisma, withOrganization, type TenantPrismaClient } from "@plugse/db";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireUser } from "@/auth/sessao";
import type { Role } from "@/modules/core/equipe/papeis";
import { listMemberships, pickActiveMembership, type Actor } from "@/modules/core/equipe/servico";

/** Contexto de quem está agindo e em qual empresa (issue #7). */
export interface OrgContext {
  userId: string;
  organizationId: string;
  role: Role;
  organization: { id: string; name: string; slug: string };
  user: { id: string; name: string; email: string };
  /** Prisma restrito a esta empresa. Use este, e não getPrisma(), para dados da empresa. */
  db: TenantPrismaClient;
  actor: Actor;
}

/**
 * Empresa ativa da requisição. Use no início de toda página, server action e rota
 * que mexe com dados da empresa. Sem login vai para /entrar; sem empresa, para /boas-vindas.
 * A empresa e o papel vêm sempre da sessão, nunca do formulário ou da URL.
 */
export const getOrgContext = cache(async (): Promise<OrgContext> => {
  const session = await requireUser();
  const memberships = await listMemberships(getPrisma(), session.user.id);
  const active = pickActiveMembership(memberships, session.session.activeOrganizationId);
  if (!active) redirect("/boas-vindas");

  const organizationId = active.organization.id;
  return {
    userId: session.user.id,
    organizationId,
    role: active.role,
    organization: active.organization,
    user: { id: session.user.id, name: session.user.name, email: session.user.email },
    db: withOrganization(getPrisma(), organizationId),
    actor: { userId: session.user.id, organizationId, role: active.role },
  };
});

/** Troca a empresa ativa desta sessão (para quem participa de mais de uma). */
export async function setActiveOrganization(organizationId: string): Promise<boolean> {
  const session = await requireUser();
  const memberships = await listMemberships(getPrisma(), session.user.id);
  if (!memberships.some((m) => m.organization.id === organizationId)) return false;
  await getPrisma().session.update({
    where: { token: session.session.token },
    data: { activeOrganizationId: organizationId },
  });
  return true;
}
