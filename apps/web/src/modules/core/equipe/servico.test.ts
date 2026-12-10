// @vitest-environment node
import { createPrismaClient, type PrismaClient } from "@plugse/db";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  acceptInvitation,
  changeMemberRole,
  createOrganizationForUser,
  findInvitationByToken,
  getActiveMembership,
  getTeam,
  inviteMember,
  removeMember,
  revokeInvitation,
  type Actor,
} from "./servico";

const hasDb = Boolean(process.env.DATABASE_URL);
const SLUG = "teste-equipe";
const DOMAIN = "@teste-equipe.plugse.dev";
const NOW = new Date("2026-12-10T12:00:00Z");

describe.skipIf(!hasDb)("empresa, equipe e convites (banco)", () => {
  const prisma: PrismaClient = hasDb ? createPrismaClient() : (undefined as never);
  let owner: Actor;

  const cleanup = async () => {
    await prisma.organization.deleteMany({ where: { slug: { startsWith: SLUG } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  };
  const user = (name: string) =>
    prisma.user.create({ data: { email: `${name}${DOMAIN}`, name: "" } });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanup();
    const u = await user("dona");
    const org = await createOrganizationForUser(prisma, {
      userId: u.id,
      personName: "Dona",
      organizationName: "Empresa Teste",
      slug: SLUG,
      cnpj: "11.222.333/0001-81",
    });
    owner = { userId: u.id, organizationId: org.id, role: "OWNER" };
  });

  it("primeiro acesso cria a empresa com a pessoa como Proprietária", async () => {
    const active = await getActiveMembership(prisma, owner.userId);
    expect(active?.role).toBe("OWNER");
    expect(active?.organization.slug).toBe(SLUG);
    const org = await prisma.organization.findUniqueOrThrow({
      where: { id: owner.organizationId },
    });
    expect(org.cnpj).toBe("11222333000181");
  });

  it("não cria segunda empresa nem repete endereço", async () => {
    await expect(
      createOrganizationForUser(prisma, {
        userId: owner.userId,
        personName: "Dona",
        organizationName: "Outra",
        slug: `${SLUG}-2`,
      }),
    ).rejects.toMatchObject({ code: "ALREADY_HAS_ORGANIZATION" });

    const other = await user("outra");
    await expect(
      createOrganizationForUser(prisma, {
        userId: other.id,
        personName: "Outra",
        organizationName: "Outra",
        slug: SLUG,
      }),
    ).rejects.toMatchObject({ code: "SLUG_TAKEN" });
  });

  it("convite aceito com o e-mail certo vira membro com o papel do convite", async () => {
    const { token } = await inviteMember(prisma, owner, {
      email: `Recrutador${DOMAIN}`,
      role: "RECRUITER",
      now: NOW,
    });
    const invited = await user("recrutador");

    const other = await user("intrusa");
    await expect(
      acceptInvitation(prisma, { token, userId: other.id, userEmail: other.email, now: NOW }),
    ).rejects.toMatchObject({ code: "INVITATION_EMAIL_MISMATCH" });

    const membership = await acceptInvitation(prisma, {
      token,
      userId: invited.id,
      userEmail: invited.email,
      personName: "Rita",
      now: NOW,
    });
    expect(membership.role).toBe("RECRUITER");
    expect(membership.organizationId).toBe(owner.organizationId);

    await expect(
      acceptInvitation(prisma, { token, userId: invited.id, userEmail: invited.email, now: NOW }),
    ).rejects.toMatchObject({ code: "INVITATION_USED" });
  });

  it("convite expira em 7 dias", async () => {
    const { token } = await inviteMember(prisma, owner, {
      email: `tarde${DOMAIN}`,
      role: "ADMIN",
      now: NOW,
    });
    const in6days = new Date(NOW.getTime() + 6 * 86_400_000);
    const in7days = new Date(NOW.getTime() + 7 * 86_400_000);
    expect((await findInvitationByToken(prisma, token, in6days))?.status).toBe("valid");
    expect((await findInvitationByToken(prisma, token, in7days))?.status).toBe("expired");

    const late = await user("tarde");
    await expect(
      acceptInvitation(prisma, { token, userId: late.id, userEmail: late.email, now: in7days }),
    ).rejects.toMatchObject({ code: "INVITATION_EXPIRED" });
  });

  it("convidar de novo cancela o convite anterior; convite cancelado não vale", async () => {
    const first = await inviteMember(prisma, owner, {
      email: `ana${DOMAIN}`,
      role: "RECRUITER",
      now: NOW,
    });
    await inviteMember(prisma, owner, { email: `ana${DOMAIN}`, role: "ADMIN", now: NOW });
    expect((await findInvitationByToken(prisma, first.token, NOW))?.status).toBe("revoked");

    const team = await getTeam(prisma, owner.organizationId, NOW);
    expect(team.invitations).toHaveLength(1);
    expect(team.invitations[0]?.role).toBe("ADMIN");

    await revokeInvitation(prisma, owner, team.invitations[0]!.id, NOW);
    expect((await getTeam(prisma, owner.organizationId, NOW)).invitations).toHaveLength(0);
  });

  it("papéis são aplicados nas ações", async () => {
    const add = async (name: string, role: "ADMIN" | "RECRUITER") => {
      const u = await user(name);
      const m = await prisma.membership.create({
        data: { organizationId: owner.organizationId, userId: u.id, role },
      });
      return { actor: { userId: u.id, organizationId: owner.organizationId, role } as Actor, m };
    };
    const admin = await add("admin", "ADMIN");
    const rec = await add("rec", "RECRUITER");
    const rec2 = await add("rec2", "RECRUITER");
    const ownerMembership = await prisma.membership.findFirstOrThrow({
      where: { userId: owner.userId },
    });

    await expect(
      inviteMember(prisma, rec.actor, { email: `x${DOMAIN}`, role: "RECRUITER" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(changeMemberRole(prisma, admin.actor, rec.m.id, "ADMIN")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(removeMember(prisma, admin.actor, ownerMembership.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(removeMember(prisma, rec.actor, rec2.m.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    expect((await changeMemberRole(prisma, owner, rec.m.id, "ADMIN")).role).toBe("ADMIN");
    await removeMember(prisma, admin.actor, rec2.m.id);
    expect((await getTeam(prisma, owner.organizationId)).members).toHaveLength(3);
  });

  it("não age sobre membros de outra empresa", async () => {
    const otherOwner = await user("outra-dona");
    const otherOrg = await createOrganizationForUser(prisma, {
      userId: otherOwner.id,
      personName: "Outra",
      organizationName: "Outra",
      slug: `${SLUG}-outra`,
    });
    const otherMembership = await prisma.membership.findFirstOrThrow({
      where: { organizationId: otherOrg.id },
    });
    await expect(removeMember(prisma, owner, otherMembership.id)).rejects.toMatchObject({
      code: "MEMBER_NOT_FOUND",
    });
  });

  it("já membro não recebe convite", async () => {
    await expect(
      inviteMember(prisma, owner, { email: `DONA${DOMAIN}`, role: "ADMIN" }),
    ).rejects.toMatchObject({ code: "ALREADY_MEMBER" });
  });
});
