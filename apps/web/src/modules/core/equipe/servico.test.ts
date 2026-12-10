// @vitest-environment node
import {
  createPrismaClient,
  withOrganization,
  type PrismaClient,
  type TenantPrismaClient,
} from "@plugse/db";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  acceptInvitation,
  changeMemberRole,
  createOrganizationForUser,
  findInvitationByToken,
  listMemberships,
  pickActiveMembership,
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
  let db: TenantPrismaClient;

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
    db = withOrganization(prisma, org.id);
  });

  it("primeiro acesso cria a empresa com a pessoa como Proprietária", async () => {
    const active = pickActiveMembership(await listMemberships(prisma, owner.userId));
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
    const { token } = await inviteMember(db, owner, {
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
    const { token } = await inviteMember(db, owner, {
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
    const first = await inviteMember(db, owner, {
      email: `ana${DOMAIN}`,
      role: "RECRUITER",
      now: NOW,
    });
    await inviteMember(db, owner, { email: `ana${DOMAIN}`, role: "ADMIN", now: NOW });
    expect((await findInvitationByToken(prisma, first.token, NOW))?.status).toBe("revoked");

    const team = await getTeam(db, NOW);
    expect(team.invitations).toHaveLength(1);
    expect(team.invitations[0]?.role).toBe("ADMIN");

    await revokeInvitation(db, owner, team.invitations[0]!.id, NOW);
    expect((await getTeam(db, NOW)).invitations).toHaveLength(0);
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
      inviteMember(db, rec.actor, { email: `x${DOMAIN}`, role: "RECRUITER" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(changeMemberRole(db, admin.actor, rec.m.id, "ADMIN")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(removeMember(db, admin.actor, ownerMembership.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(removeMember(db, rec.actor, rec2.m.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    expect((await changeMemberRole(db, owner, rec.m.id, "ADMIN")).role).toBe("ADMIN");
    await removeMember(db, admin.actor, rec2.m.id);
    expect((await getTeam(db)).members).toHaveLength(3);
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
    await expect(removeMember(db, owner, otherMembership.id)).rejects.toMatchObject({
      code: "MEMBER_NOT_FOUND",
    });
  });

  it("já membro não recebe convite", async () => {
    await expect(
      inviteMember(db, owner, { email: `DONA${DOMAIN}`, role: "ADMIN" }),
    ).rejects.toMatchObject({ code: "ALREADY_MEMBER" });
  });
});

describe("pickActiveMembership", () => {
  const m = (id: string) => ({
    membershipId: `m-${id}`,
    userId: "u",
    role: "ADMIN" as const,
    organization: { id, name: id, slug: id },
  });

  it("usa a empresa da sessão se a pessoa ainda fizer parte; senão a mais antiga", () => {
    expect(pickActiveMembership([m("a"), m("b")], "b")?.organization.id).toBe("b");
    expect(pickActiveMembership([m("a"), m("b")], "removida")?.organization.id).toBe("a");
    expect(pickActiveMembership([m("a"), m("b")], null)?.organization.id).toBe("a");
    expect(pickActiveMembership([], "a")).toBeNull();
  });
});
