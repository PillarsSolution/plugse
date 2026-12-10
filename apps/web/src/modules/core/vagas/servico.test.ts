// @vitest-environment node
import {
  createPrismaClient,
  withOrganization,
  type PrismaClient,
  type TenantPrismaClient,
} from "@plugse/db";
import { getEntitlements } from "@plugse/platform";
import { seedPlanCatalog } from "@plugse/platform/catalog";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { registry } from "@/modules";
import type { Actor } from "@/modules/core/equipe/servico";
import { CONFIDENTIAL_COMPANY_LABEL } from "./catalogo";
import {
  getPublicJob,
  listPublicCareerJobs,
  recordPublicJobView,
  resolvePublicJobByShortCode,
} from "./publica";
import {
  closeJob,
  createJob,
  getOrganizationJob,
  listOrganizationJobs,
  pauseJob,
  publishJob,
  updateJob,
} from "./servico";

const hasDb = Boolean(process.env.DATABASE_URL);
const SLUG_PREFIX = "teste-vagas";
const EMAIL_DOMAIN = "@teste-vagas.plugse.dev";
const NOW = new Date("2026-12-10T15:00:00Z");

describe.skipIf(!hasDb)("cadastro de vagas (banco)", () => {
  const prisma: PrismaClient = hasDb ? createPrismaClient() : (undefined as never);
  let orgId: string;
  let actor: Actor;
  let db: TenantPrismaClient;

  const cleanup = async () => {
    await prisma.organization.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } });
  };

  const loadEntitlements = (organizationId = orgId) =>
    getEntitlements({ prisma, registry, organizationId, now: NOW });

  beforeAll(async () => {
    await seedPlanCatalog(prisma);
  });

  beforeEach(async () => {
    await cleanup();
    const user = await prisma.user.create({
      data: { email: `dono${EMAIL_DOMAIN}`, name: "Dono Vagas" },
    });
    const org = await prisma.organization.create({
      data: {
        name: "Mercado Bom Preço",
        slug: `${SLUG_PREFIX}-principal`,
        logoUrl: "https://cdn.exemplo.com/mercado-bom-preco.png",
        plan: "START", // START = 1 vaga ativa
        memberships: { create: { userId: user.id, role: "OWNER" } },
      },
    });
    orgId = org.id;
    actor = { userId: user.id, organizationId: org.id, role: "OWNER" };
    db = withOrganization(prisma, org.id);
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("cria vaga com as 6 etapas padrão do Kanban, edita, publica, pausa e encerra", async () => {
    const created = await createJob(db, actor, {
      title: "Atendente de Padaria",
      description: "Atendimento no balcão, reposição de vitrine e organização.",
      department: "Atendimento",
      city: "Belo Horizonte",
      state: "MG",
      workMode: "ON_SITE",
      regime: "CLT",
      schedule: "INTEGRAL",
      salaryMin: 1850,
      salaryMax: 2100,
      showSalary: true,
      benefits: ["Vale-transporte", "Vale-refeição"],
      isConfidential: false,
      screeningQuestions: [
        { id: "q-1", pergunta: "Disponibilidade aos sábados?", tipo: "sim_nao" },
      ],
    });

    expect(created.status).toBe("DRAFT");
    expect(created.publishedAt).toBeNull();
    expect(created.slug).toBe("atendente-de-padaria");
    expect(
      created.pipelineStages.map((s) => ({ name: s.name, type: s.type, order: s.order })),
    ).toEqual([
      { name: "Inscritos", type: "APPLIED", order: 0 },
      { name: "Triagem", type: "SCREENING", order: 1 },
      { name: "Entrevista", type: "INTERVIEW", order: 2 },
      { name: "Proposta", type: "OFFER", order: 3 },
      { name: "Contratado", type: "HIRED", order: 4 },
      { name: "Reprovado", type: "REJECTED", order: 5 },
    ]);

    // Slug duplicado na mesma empresa recebe sufixo numérico
    const second = await createJob(db, actor, {
      title: "Atendente de Padaria",
      description: "Segunda vaga para o turno da tarde/noite.",
    });
    expect(second.slug).toBe("atendente-de-padaria-2");

    // Editar vaga preserva slug e atualiza campos
    const updated = await updateJob(db, actor, created.id, {
      title: "Atendente de Padaria Sênior",
      description: "Atendimento no balcão, abertura da loja e apoio à equipe.",
      department: "Loja",
      city: "Contagem",
      state: "MG",
      workMode: "HYBRID",
      regime: "CLT",
      schedule: "PARCIAL",
      salaryMin: 2200,
      salaryMax: 2500,
      showSalary: false,
      benefits: ["Vale-transporte", "Plano de saúde"],
      isConfidential: true,
      screeningQuestions: [],
    });
    expect(updated.slug).toBe("atendente-de-padaria");
    expect(updated.title).toBe("Atendente de Padaria Sênior");
    expect(updated.showSalary).toBe(false);
    expect(updated.isConfidential).toBe(true);

    // Rascunho não pode ser pausado diretamente
    await expect(pauseJob(db, actor, created.id)).rejects.toMatchObject({
      code: "INVALID_STATUS_TRANSITION",
    });

    // Publicar -> Pausar -> Republicar (mantém publishedAt original) -> Encerrar
    const ent = await loadEntitlements();
    const published = await publishJob(db, actor, created.id, ent, NOW);
    expect(published.status).toBe("PUBLISHED");
    expect(published.publishedAt).toEqual(NOW);

    const paused = await pauseJob(db, actor, created.id);
    expect(paused.status).toBe("PAUSED");

    const later = new Date("2026-12-12T10:00:00Z");
    const republished = await publishJob(db, actor, created.id, ent, later);
    expect(republished.status).toBe("PUBLISHED");
    expect(republished.publishedAt).toEqual(NOW);

    const closed = await closeJob(db, actor, created.id);
    expect(closed.status).toBe("CLOSED");

    // Vaga encerrada não pode mais ser editada nem republicada
    await expect(
      updateJob(db, actor, created.id, {
        title: "Tentativa",
        description: "Tentativa de editar vaga já encerrada.",
      }),
    ).rejects.toMatchObject({ code: "JOB_CLOSED" });

    await expect(publishJob(db, actor, created.id, ent)).rejects.toMatchObject({
      code: "JOB_CLOSED",
    });
  });

  it("respeita o limite de vagas ativas vindo dos direitos do plano e libera ao pausar ou encerrar", async () => {
    const entStart = await loadEntitlements();

    // Plano START permite 1 vaga publicada, mas rascunhos são livres
    const vaga1 = await createJob(
      db,
      actor,
      {
        title: "Operador de Caixa",
        description: "Operação de caixa, fechamento diário e atendimento.",
      },
      { publish: true, entitlements: entStart, now: NOW },
    );
    expect(vaga1.status).toBe("PUBLISHED");

    const vaga2 = await createJob(db, actor, {
      title: "Repositor de Estoque",
      description: "Recebimento de mercadorias e organização de gôndolas.",
    });
    expect(vaga2.status).toBe("DRAFT");

    // Tentar publicar a 2ª vaga com 1 já ativa no START bloqueia
    await expect(publishJob(db, actor, vaga2.id, entStart, NOW)).rejects.toMatchObject({
      code: "ACTIVE_JOBS_LIMIT_REACHED",
    });

    // Criar uma 3ª já publicada também bloqueia
    await expect(
      createJob(
        db,
        actor,
        {
          title: "Auxiliar Administrativo",
          description: "Apoio administrativo, arquivo e lançamento de notas.",
        },
        { publish: true, entitlements: entStart, now: NOW },
      ),
    ).rejects.toMatchObject({ code: "ACTIVE_JOBS_LIMIT_REACHED" });

    // Pausar a vaga 1 libera o limite do plano para publicar a vaga 2
    await pauseJob(db, actor, vaga1.id);
    const vaga2Published = await publishJob(db, actor, vaga2.id, entStart, NOW);
    expect(vaga2Published.status).toBe("PUBLISHED");

    // Exceção de plano (OrganizationModule) aumentando vagasAtivas para 2 permite republicar a vaga 1
    await prisma.organizationModule.create({
      data: {
        organizationId: orgId,
        moduleKey: "core",
        enabled: true,
        limits: { vagasAtivas: 2 },
        reason: "piloto",
      },
    });
    const entPiloto = await loadEntitlements();
    const vaga1Republished = await publishJob(db, actor, vaga1.id, entPiloto, NOW);
    expect(vaga1Republished.status).toBe("PUBLISHED");

    const { counts } = await listOrganizationJobs(db);
    expect(counts.PUBLISHED).toBe(2);
  });

  it("vaga confidencial oculta nome e logo da empresa nas consultas públicas", async () => {
    await prisma.organization.update({
      where: { id: orgId },
      data: { plan: "ESSENCIAL" },
    });
    const ent = await loadEntitlements();

    const publica = await createJob(
      db,
      actor,
      {
        title: "Vendedor Interno",
        description: "Vendas por telefone e atendimento a clientes recorrentes.",
        isConfidential: false,
      },
      { publish: true, entitlements: ent, now: NOW },
    );

    const confidencial = await createJob(
      db,
      actor,
      {
        title: "Gerente Geral",
        description: "Gestão estratégica da unidade, metas e liderança de equipe.",
        isConfidential: true,
        salaryMin: 7000,
        salaryMax: 9000,
        showSalary: false,
      },
      { publish: true, entitlements: ent, now: NOW },
    );

    const rascunho = await createJob(db, actor, {
      title: "Rascunho Interno",
      description: "Vaga ainda não publicada não deve aparecer publicamente.",
    });

    const orgSlug = `${SLUG_PREFIX}-principal`;

    // /vagas/[orgSlug]/[jobSlug] NUNCA resolve vaga confidencial (não revela a empresa pela URL)
    expect(await getPublicJob(prisma, orgSlug, confidencial.slug)).toBeNull();

    // Rota própria /vaga/[shortCode] resolve a vaga confidencial sem expor nome, logo ou slug da empresa
    const resolvedConfidencial = await resolvePublicJobByShortCode(prisma, confidencial.shortCode);
    expect(resolvedConfidencial?.kind).toBe("confidential");
    const viewConfidencial = resolvedConfidencial?.job ?? null;
    expect(viewConfidencial).not.toBeNull();
    expect(viewConfidencial?.company).toEqual({
      name: null,
      logoUrl: null,
      displayName: CONFIDENTIAL_COMPANY_LABEL,
      isConfidential: true,
    });
    expect(viewConfidencial?.salaryMin).toBeNull();
    expect(viewConfidencial?.salaryMax).toBeNull();
    expect(JSON.stringify(resolvedConfidencial)).not.toContain("Mercado Bom Preço");
    expect(JSON.stringify(resolvedConfidencial)).not.toContain("mercado-bom-preco.png");
    expect(JSON.stringify(resolvedConfidencial)).not.toContain(orgSlug);

    // Link curto de vaga aberta redireciona para /vagas/[orgSlug]/[jobSlug]
    const resolvedPublica = await resolvePublicJobByShortCode(prisma, publica.shortCode);
    expect(resolvedPublica).toMatchObject({
      kind: "redirect",
      destinationPath: `/vagas/${orgSlug}/${publica.slug}`,
    });

    // Acesso direto à vaga aberta traz nome e logo da empresa
    const viewPublica = await getPublicJob(prisma, orgSlug, publica.slug);
    expect(viewPublica?.company).toEqual({
      name: "Mercado Bom Preço",
      logoUrl: "https://cdn.exemplo.com/mercado-bom-preco.png",
      displayName: "Mercado Bom Preço",
      isConfidential: false,
    });

    // Rascunho não aparece publicamente nem por slug nem por link curto
    expect(await getPublicJob(prisma, orgSlug, rascunho.slug)).toBeNull();
    expect(await resolvePublicJobByShortCode(prisma, rascunho.shortCode)).toBeNull();

    // Lista pública da página de carreiras da empresa não expõe a vaga confidencial
    const careerPage = await listPublicCareerJobs(prisma, orgSlug);
    expect(careerPage?.jobs.map((j) => j.slug)).toEqual([publica.slug]);

    // Contagem de visualizações: incrementa apenas vagas publicadas sem alterar updatedAt
    const beforeView = await getOrganizationJob(db, publica.id);
    expect(beforeView?.viewsCount).toBe(0);

    expect(await recordPublicJobView(prisma, publica.id)).toBe(true);
    expect(await recordPublicJobView(prisma, publica.id)).toBe(true);
    expect(await recordPublicJobView(prisma, confidencial.id)).toBe(true);
    expect(await recordPublicJobView(prisma, rascunho.id)).toBe(false);

    const afterPublica = await getOrganizationJob(db, publica.id);
    const afterConfidencial = await getOrganizationJob(db, confidencial.id);
    const afterRascunho = await getOrganizationJob(db, rascunho.id);
    expect(afterPublica?.viewsCount).toBe(2);
    expect(afterPublica?.updatedAt).toEqual(beforeView?.updatedAt);
    expect(afterConfidencial?.viewsCount).toBe(1);
    expect(afterRascunho?.viewsCount).toBe(0);
  });

  it("isola vagas por empresa e bloqueia papel sem permissão", async () => {
    const otherOrg = await prisma.organization.create({
      data: { name: "Outra Empresa", slug: `${SLUG_PREFIX}-outra`, plan: "ESSENCIAL" },
    });
    const dbOther = withOrganization(prisma, otherOrg.id);
    const otherActor: Actor = { userId: actor.userId, organizationId: otherOrg.id, role: "OWNER" };

    const otherJob = await createJob(dbOther, otherActor, {
      title: "Vaga de Outra Empresa",
      description: "Não pode ser vista nem alterada pela empresa principal.",
    });

    expect(await getOrganizationJob(db, otherJob.id)).toBeNull();
    await expect(
      updateJob(db, actor, otherJob.id, {
        title: "Tentativa",
        description: "Tentativa de alterar vaga de outro tenant.",
      }),
    ).rejects.toMatchObject({ code: "JOB_NOT_FOUND" });
    await expect(closeJob(db, actor, otherJob.id)).rejects.toMatchObject({
      code: "JOB_NOT_FOUND",
    });

    const hiringManager: Actor = { ...actor, role: "HIRING_MANAGER" };
    await expect(
      createJob(db, hiringManager, {
        title: "Bloqueada",
        description: "Gestor da vaga não gerencia cadastro no piloto.",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
