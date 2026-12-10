// Dados fictícios para desenvolvimento local, preview e homologação. Nunca rodar em produção.
import "dotenv/config";
import type { PrismaClient } from "./generated/prisma/client";
import { createPrismaClient } from "./client";
import { DEFAULT_PIPELINE_STAGES, lgpdExpiry } from "./defaults";

export const DEMO_ORG_SLUG = "empresa-demo";

export async function seed(prisma: PrismaClient) {
  const appEnv = process.env.APP_ENV?.trim().toLowerCase();
  if (appEnv === "producao" || appEnv === "production") {
    throw new Error("Seed bloqueado em produção.");
  }

  await prisma.organization.deleteMany({ where: { slug: DEMO_ORG_SLUG } });

  const org = await prisma.organization.create({
    data: { name: "Empresa Demo", slug: DEMO_ORG_SLUG, plan: "ESSENCIAL" },
  });

  const owner = await prisma.user.upsert({
    where: { email: "dono@demo.plugse.com.br" },
    update: {},
    create: { email: "dono@demo.plugse.com.br", name: "Dona Demo" },
  });
  await prisma.membership.create({
    data: { organizationId: org.id, userId: owner.id, role: "OWNER" },
  });

  const job = await prisma.job.create({
    data: {
      organizationId: org.id,
      title: "Atendente de Loja",
      slug: "atendente-de-loja",
      description: "Atendimento ao cliente, organização da loja e apoio no caixa.",
      city: "Belo Horizonte",
      state: "MG",
      regime: "CLT",
      schedule: "INTEGRAL",
      salaryMin: 1900,
      salaryMax: 2200,
      benefits: ["Vale-transporte", "Vale-refeição"],
      status: "PUBLISHED",
      publishedAt: new Date(),
      pipelineStages: {
        create: DEFAULT_PIPELINE_STAGES.map((s, order) => ({
          ...s,
          order,
          organizationId: org.id,
        })),
      },
    },
    include: { pipelineStages: { orderBy: { order: "asc" } } },
  });
  const applied = job.pipelineStages[0]!;

  const pessoas = [
    { name: "Ana Fictícia", email: "ana@exemplo.com", phone: "+5531900000001" },
    { name: "Bruno Fictício", email: "bruno@exemplo.com", phone: "+5531900000002" },
    { name: "Carla Fictícia", email: "carla@exemplo.com", phone: "+5531900000003" },
  ];
  for (const p of pessoas) {
    await prisma.candidate.create({
      data: {
        ...p,
        organizationId: org.id,
        city: "Belo Horizonte",
        state: "MG",
        lgpdExpiresAt: lgpdExpiry(),
        applications: {
          create: { organizationId: org.id, jobId: job.id, stageId: applied.id },
        },
      },
    });
  }

  return { organizationId: org.id, jobId: job.id };
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const prisma = createPrismaClient();
  seed(prisma)
    .then((r) => console.warn(`Seed concluído: empresa ${r.organizationId}`))
    .finally(() => prisma.$disconnect());
}
