import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient, type PrismaClient } from "./index";
import { scopeArgs, TENANT_MODELS, TenantViolationError, withOrganization } from "./tenant";

const schemaDir = join(import.meta.dirname, "../prisma/schema");

describe("lista de modelos da empresa", () => {
  it("bate com os modelos do schema que têm organizationId", () => {
    const models: string[] = [];
    for (const file of readdirSync(schemaDir)) {
      const text = readFileSync(join(schemaDir, file), "utf8");
      for (const m of text.matchAll(/model (\w+) \{([\s\S]*?)\n\}/g)) {
        if (/^\s+organizationId\s+String\s/m.test(m[2]!)) models.push(m[1]!);
      }
    }
    expect([...models].sort()).toEqual([...TENANT_MODELS].sort());
  });
});

describe("scopeArgs", () => {
  it("filtra leituras e protege escritas", () => {
    expect(scopeArgs("Job", "findMany", { where: { status: "PUBLISHED" } }, "A")).toEqual({
      where: { AND: [{ status: "PUBLISHED" }, { organizationId: "A" }] },
    });
    expect(scopeArgs("Job", "findUnique", { where: { id: "1" } }, "A")).toEqual({
      where: { id: "1", AND: [{ organizationId: "A" }] },
    });
    expect(scopeArgs("Job", "create", { data: { title: "x" } }, "A")).toEqual({
      data: { title: "x", organizationId: "A" },
    });
    expect(() => scopeArgs("Job", "create", { data: { organizationId: "B" } }, "A")).toThrow(
      TenantViolationError,
    );
    expect(() =>
      scopeArgs("Job", "update", { where: { id: "1" }, data: { organizationId: "B" } }, "A"),
    ).toThrow(TenantViolationError);
    expect(() => scopeArgs("Organization", "create", { data: {} }, "A")).toThrow(
      TenantViolationError,
    );
  });

  it("não mexe em modelos fora da empresa", () => {
    expect(scopeArgs("User", "findMany", { where: { email: "x" } }, "A")).toEqual({
      where: { email: "x" },
    });
  });
});

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("empresa A não lê nem altera dados da empresa B (banco)", () => {
  const prisma: PrismaClient = hasDb ? createPrismaClient() : (undefined as never);
  const slugs = ["teste-tenant-a", "teste-tenant-b"];
  let orgA: string;
  let orgB: string;
  let jobB: string;
  let candidateB: string;

  const cleanup = () => prisma.organization.deleteMany({ where: { slug: { in: slugs } } });

  beforeAll(async () => {
    await cleanup();
    const [a, b] = await Promise.all(
      slugs.map((slug) => prisma.organization.create({ data: { name: slug, slug } })),
    );
    orgA = a!.id;
    orgB = b!.id;
    for (const org of [orgA, orgB]) {
      const job = await prisma.job.create({
        data: {
          organizationId: org,
          title: `Vaga ${org}`,
          slug: "vaga",
          description: "Descrição",
          pipelineStages: {
            create: [{ organizationId: org, name: "Inscritos", order: 0, type: "APPLIED" }],
          },
        },
      });
      const candidate = await prisma.candidate.create({
        data: {
          organizationId: org,
          name: "Pessoa Fictícia",
          email: "pessoa@exemplo.com",
          phone: "+5531900000009",
          lgpdExpiresAt: new Date("2028-01-01"),
        },
      });
      if (org === orgB) {
        jobB = job.id;
        candidateB = candidate.id;
      }
    }
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("lê só os dados da própria empresa", async () => {
    const dbA = withOrganization(prisma, orgA);
    const jobs = await dbA.job.findMany();
    expect(jobs.map((j) => j.organizationId)).toEqual([orgA]);
    expect(await dbA.job.findUnique({ where: { id: jobB } })).toBeNull();
    expect(await dbA.job.findFirst({ where: { id: jobB } })).toBeNull();
    expect(await dbA.candidate.count()).toBe(1);
    expect(await dbA.pipelineStage.count({ where: { jobId: jobB } })).toBe(0);
    expect(await dbA.organization.findMany()).toHaveLength(1);
    expect(await dbA.organization.findUnique({ where: { id: orgB } })).toBeNull();
  });

  it("não altera nem apaga dados de outra empresa", async () => {
    const dbA = withOrganization(prisma, orgA);
    await expect(
      dbA.job.update({ where: { id: jobB }, data: { title: "Invadida" } }),
    ).rejects.toThrow();
    expect((await dbA.job.updateMany({ where: { id: jobB }, data: { title: "x" } })).count).toBe(0);
    await expect(dbA.candidate.delete({ where: { id: candidateB } })).rejects.toThrow();
    expect((await dbA.candidate.deleteMany({ where: { id: candidateB } })).count).toBe(0);

    const intact = await prisma.job.findUniqueOrThrow({ where: { id: jobB } });
    expect(intact.title).toBe(`Vaga ${orgB}`);
    expect(await prisma.candidate.count({ where: { id: candidateB } })).toBe(1);
  });

  it("não grava na outra empresa nem move registros entre empresas", async () => {
    const dbA = withOrganization(prisma, orgA);
    await expect(
      dbA.job.create({
        data: { organizationId: orgB, title: "x", slug: "x", description: "x" },
      }),
    ).rejects.toThrow(TenantViolationError);
    const [ownJob] = await dbA.job.findMany();
    await expect(
      dbA.job.update({ where: { id: ownJob!.id }, data: { organizationId: orgB } }),
    ).rejects.toThrow(TenantViolationError);

    const created = await dbA.job.create({
      data: { title: "Nova", slug: "nova", description: "x" } as never,
    });
    expect(created.organizationId).toBe(orgA);
  });
});
