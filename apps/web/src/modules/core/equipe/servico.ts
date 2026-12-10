// Empresa, equipe e convites (issue #6). Toda função recebe o Prisma por parâmetro para ser testável.
// Funções dentro de uma empresa recebem o cliente com empresa (withOrganization, issue #7).
// As que recebem o PrismaClient sem empresa acontecem antes de haver empresa (cadastro, convite
// por token) e filtram pelo usuário ou pelo token.

import type { PrismaClient, TenantPrismaClient } from "@plugse/db";
import { isValidCnpj, normalizeCnpj } from "./cnpj";
import {
  generateInvitationToken,
  hashInvitationToken,
  invitationExpiresAt,
  isValidEmail,
  normalizeEmail,
} from "./convite-token";
import { TeamError } from "./erros";
import {
  canChangeRole,
  canInvite,
  canManageInvitations,
  canRemoveMember,
  type AssignableRole,
  type Role,
} from "./papeis";
import { slugProblem } from "./slug";

/** Quem está agindo, dentro de uma empresa. */
export interface Actor {
  userId: string;
  organizationId: string;
  role: Role;
}

export interface ActiveMembership {
  membershipId: string;
  userId: string;
  role: Role;
  organization: { id: string; name: string; slug: string };
}

/** Empresas de que o usuário participa, da mais antiga para a mais nova. */
export async function listMemberships(
  prisma: PrismaClient,
  userId: string,
): Promise<ActiveMembership[]> {
  const rows = await prisma.membership.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: { organization: { select: { id: true, name: true, slug: true } } },
  });
  return rows.map((m) => ({
    membershipId: m.id,
    userId: m.userId,
    role: m.role,
    organization: m.organization,
  }));
}

/**
 * Empresa ativa: a escolhida na sessão, se a pessoa ainda fizer parte dela;
 * senão, a mais antiga. Sem empresa, null.
 */
export function pickActiveMembership(
  memberships: readonly ActiveMembership[],
  activeOrganizationId?: string | null,
): ActiveMembership | null {
  return (
    memberships.find((m) => m.organization.id === activeOrganizationId) ?? memberships[0] ?? null
  );
}

export interface CreateOrganizationInput {
  userId: string;
  personName: string;
  organizationName: string;
  slug: string;
  cnpj?: string | null;
}

/** Primeiro acesso: cria a empresa e torna a pessoa Proprietária. */
export async function createOrganizationForUser(
  prisma: PrismaClient,
  input: CreateOrganizationInput,
) {
  const personName = input.personName.trim();
  const organizationName = input.organizationName.trim();
  const slug = input.slug.trim().toLowerCase();
  const cnpj = input.cnpj?.trim() ? normalizeCnpj(input.cnpj) : null;

  if (personName.length < 2 || organizationName.length < 2) {
    throw new TeamError("INVALID_INPUT", "Informe seu nome e o nome da empresa.");
  }
  const problem = slugProblem(slug);
  if (problem) throw new TeamError("INVALID_INPUT", problem);
  if (cnpj && !isValidCnpj(cnpj)) {
    throw new TeamError("INVALID_INPUT", "CNPJ inválido. Confira os números ou deixe em branco.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.membership.count({ where: { userId: input.userId } });
    if (existing > 0) throw new TeamError("ALREADY_HAS_ORGANIZATION");

    const taken = await tx.organization.findFirst({
      where: { OR: [{ slug }, ...(cnpj ? [{ cnpj }] : [])] },
      select: { slug: true },
    });
    if (taken) {
      throw taken.slug === slug
        ? new TeamError("SLUG_TAKEN")
        : new TeamError("INVALID_INPUT", "Já existe uma empresa com este CNPJ no Plugse.");
    }

    await tx.user.update({ where: { id: input.userId }, data: { name: personName } });
    return tx.organization.create({
      data: {
        name: organizationName,
        slug,
        cnpj,
        memberships: { create: { userId: input.userId, role: "OWNER" } },
      },
    });
  });
}

export async function getTeam(db: TenantPrismaClient, now = new Date()) {
  const [members, invitations] = await Promise.all([
    db.membership.findMany({
      orderBy: { createdAt: "asc" },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    db.invitation.findMany({
      where: { acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
    }),
  ]);
  return { members, invitations };
}

export interface InviteInput {
  email: string;
  role: AssignableRole;
  now?: Date;
}

/**
 * Cria um convite e devolve o token (que só existe aqui e no e-mail).
 * Convidar de novo o mesmo e-mail cancela o convite anterior.
 */
export async function inviteMember(db: TenantPrismaClient, actor: Actor, input: InviteInput) {
  const now = input.now ?? new Date();
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) throw new TeamError("INVALID_INPUT", "Informe um e-mail válido.");
  if (!canInvite(actor.role, input.role)) throw new TeamError("FORBIDDEN");

  const alreadyMember = await db.membership.findFirst({
    where: { user: { email } },
    select: { id: true },
  });
  if (alreadyMember) throw new TeamError("ALREADY_MEMBER");

  const token = generateInvitationToken();
  const invitation = await db.$transaction(async (tx) => {
    await tx.invitation.updateMany({
      where: { email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });
    return tx.invitation.create({
      data: {
        organizationId: actor.organizationId,
        email,
        role: input.role,
        tokenHash: hashInvitationToken(token),
        invitedById: actor.userId,
        expiresAt: invitationExpiresAt(now),
        createdAt: now,
      },
    });
  });
  return { invitation, token };
}

export async function revokeInvitation(
  db: TenantPrismaClient,
  actor: Actor,
  invitationId: string,
  now = new Date(),
) {
  if (!canManageInvitations(actor.role)) throw new TeamError("FORBIDDEN");
  const { count } = await db.invitation.updateMany({
    where: { id: invitationId, acceptedAt: null, revokedAt: null },
    data: { revokedAt: now },
  });
  if (count === 0) throw new TeamError("INVITATION_NOT_FOUND");
}

export type InvitationStatus = "valid" | "expired" | "used" | "revoked";

/** Busca o convite pelo token do link. Devolve null se não existir. */
export async function findInvitationByToken(prisma: PrismaClient, token: string, now = new Date()) {
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    include: {
      organization: { select: { id: true, name: true } },
      invitedBy: { select: { name: true } },
    },
  });
  if (!invitation) return null;
  const status: InvitationStatus = invitation.acceptedAt
    ? "used"
    : invitation.revokedAt
      ? "revoked"
      : invitation.expiresAt <= now
        ? "expired"
        : "valid";
  return { invitation, status };
}

const STATUS_ERROR = {
  expired: "INVITATION_EXPIRED",
  used: "INVITATION_USED",
  revoked: "INVITATION_REVOKED",
} as const;

export interface AcceptInput {
  token: string;
  userId: string;
  userEmail: string;
  personName?: string;
  now?: Date;
}

/** Aceita o convite: só quem entrou com o e-mail convidado. Cada convite vale uma vez. */
export async function acceptInvitation(prisma: PrismaClient, input: AcceptInput) {
  const now = input.now ?? new Date();
  const found = await findInvitationByToken(prisma, input.token, now);
  if (!found) throw new TeamError("INVITATION_NOT_FOUND");
  const { invitation, status } = found;
  if (status !== "valid") throw new TeamError(STATUS_ERROR[status]);
  if (normalizeEmail(input.userEmail) !== invitation.email) {
    throw new TeamError("INVITATION_EMAIL_MISMATCH");
  }

  return prisma.$transaction(async (tx) => {
    // Marca como usado só se ainda estiver pendente: dois cliques simultâneos não criam duas entradas.
    const { count } = await tx.invitation.updateMany({
      where: { id: invitation.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
      data: { acceptedAt: now },
    });
    if (count === 0) throw new TeamError("INVITATION_USED");

    const name = input.personName?.trim();
    if (name && name.length >= 2) {
      await tx.user.update({ where: { id: input.userId }, data: { name } });
    }
    return tx.membership.upsert({
      where: {
        organizationId_userId: { organizationId: invitation.organizationId, userId: input.userId },
      },
      create: {
        organizationId: invitation.organizationId,
        userId: input.userId,
        role: invitation.role,
      },
      update: {},
    });
  });
}

async function findMember(db: TenantPrismaClient, membershipId: string) {
  const target = await db.membership.findFirst({ where: { id: membershipId } });
  if (!target) throw new TeamError("MEMBER_NOT_FOUND");
  return target;
}

export async function changeMemberRole(
  db: TenantPrismaClient,
  actor: Actor,
  membershipId: string,
  role: Role,
) {
  const target = await findMember(db, membershipId);
  if (!canChangeRole(actor.role, target.role, role)) throw new TeamError("FORBIDDEN");
  return db.membership.update({ where: { id: target.id }, data: { role } });
}

export async function removeMember(db: TenantPrismaClient, actor: Actor, membershipId: string) {
  const target = await findMember(db, membershipId);
  if (!canRemoveMember(actor.role, target.role, target.userId === actor.userId)) {
    throw new TeamError("FORBIDDEN");
  }
  await db.membership.delete({ where: { id: target.id } });
}
