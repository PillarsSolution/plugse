import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "./client";
import { DEMO_ORG_SLUG, seed } from "./seed";

// Teste de integração: precisa de um Postgres com as migrations aplicadas (DATABASE_URL).
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("seed", () => {
  const prisma = hasDb ? createPrismaClient() : undefined!;
  afterAll(() => prisma?.$disconnect());

  it("cria uma empresa demo com uma vaga, 6 etapas e 3 candidaturas", async () => {
    await seed(prisma);
    await seed(prisma); // idempotente

    const org = await prisma.organization.findUniqueOrThrow({
      where: { slug: DEMO_ORG_SLUG },
      include: { jobs: { include: { pipelineStages: true, applications: true } } },
    });
    expect(org.jobs).toHaveLength(1);
    expect(org.jobs[0]!.pipelineStages).toHaveLength(6);
    expect(org.jobs[0]!.applications).toHaveLength(3);
  });

  it("tem a extensão pgvector e grava um vetor de 1536 dimensões", async () => {
    const [ext] = await prisma.$queryRaw<{ extname: string }[]>`
      SELECT extname FROM pg_extension WHERE extname = 'vector'`;
    expect(ext?.extname).toBe("vector");

    const org = await prisma.organization.findUniqueOrThrow({ where: { slug: DEMO_ORG_SLUG } });
    const candidate = await prisma.candidate.findFirstOrThrow({
      where: { organizationId: org.id },
    });
    const vector = `[${Array.from({ length: 1536 }, () => 0.01).join(",")}]`;
    await prisma.$executeRaw`
      INSERT INTO candidate_embeddings (id, "organizationId", "candidateId", embedding, model, "updatedAt")
      VALUES (gen_random_uuid(), ${org.id}, ${candidate.id}, ${vector}::vector, 'teste', now())`;
    const [row] = await prisma.$queryRaw<{ dims: number }[]>`
      SELECT vector_dims(embedding) AS dims FROM candidate_embeddings WHERE "candidateId" = ${candidate.id}`;
    expect(row?.dims).toBe(1536);
  });
});
