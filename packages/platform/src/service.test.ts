import { createPrismaClient, type PrismaClient } from "@plugse/db";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PLAN_CATALOG, seedPlanCatalog } from "./catalog";
import { ModuleDisabledError, QuotaExceededError } from "./errors";
import {
  consumeQuota,
  getEntitlements,
  getQuotaUsage,
  quotaPeriodKey,
  requireModule,
  type PlatformContext,
} from "./service";
import { testRegistry as registry } from "./test-registry";

const hasDb = Boolean(process.env.DATABASE_URL);
const SLUG = "teste-plataforma";

describe("quotaPeriodKey", () => {
  it("usa o mês em UTC ou 'total'", () => {
    expect(quotaPeriodKey("month", new Date("2026-12-31T23:59:00Z"))).toBe("2026-12");
    expect(quotaPeriodKey("total")).toBe("total");
  });
});

describe.skipIf(!hasDb)("serviço de módulos (banco)", () => {
  const prisma: PrismaClient = hasDb ? createPrismaClient() : (undefined as never);
  let ctx: PlatformContext;
  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { slug: SLUG } });
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await seedPlanCatalog(prisma);
    await prisma.organization.deleteMany({ where: { slug: SLUG } });
    const org = await prisma.organization.create({
      data: { name: "Teste", slug: SLUG, plan: "START" },
    });
    ctx = { prisma, registry, organizationId: org.id, now: new Date("2026-12-10T12:00:00Z") };
  });

  it("semeia o catálogo uma vez só (idempotente)", async () => {
    expect(await seedPlanCatalog(prisma)).toBe(0);
    const count = await prisma.planModule.count();
    expect(count).toBeGreaterThanOrEqual(DEFAULT_PLAN_CATALOG.length * 4);
  });

  it("plano START: core e triagem ligados, retorno automático desligado", async () => {
    const ent = await getEntitlements(ctx);
    expect(ent.modules["core"]?.limits).toEqual({ vagasAtivas: 1 });
    expect(ent.modules["triagem-ia"]?.limits).toEqual({ triagens: 30 });
    await expect(requireModule(ctx, "feedback-auto")).rejects.toBeInstanceOf(ModuleDisabledError);
  });

  it("exceção por empresa libera módulo fora do plano (ex.: piloto)", async () => {
    await prisma.organizationModule.create({
      data: {
        organizationId: ctx.organizationId,
        moduleKey: "feedback-auto",
        enabled: true,
        reason: "piloto",
      },
    });
    await expect(requireModule(ctx, "feedback-auto")).resolves.toBeTruthy();
  });

  it("consome a cota até o limite e recusa a seguinte sem consumir", async () => {
    await prisma.planModule.update({
      where: { plan_moduleKey: { plan: "START", moduleKey: "triagem-ia" } },
      data: { limits: { triagens: 30 } },
    });
    expect(await consumeQuota(ctx, "triagem-ia", "triagens", 29)).toBe(29);
    expect(await consumeQuota(ctx, "triagem-ia", "triagens")).toBe(30);
    await expect(consumeQuota(ctx, "triagem-ia", "triagens")).rejects.toBeInstanceOf(
      QuotaExceededError,
    );
    expect(await getQuotaUsage(ctx, "triagem-ia", "triagens")).toBe(30);

    // Mês seguinte começa do zero
    const janeiro = { ...ctx, now: new Date("2027-01-02T12:00:00Z") };
    expect(await consumeQuota(janeiro, "triagem-ia", "triagens")).toBe(1);
  });

  it("não ultrapassa o limite com consumo concorrente", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 40 }, () => consumeQuota(ctx, "triagem-ia", "triagens")),
    );
    const ok = results.filter((r) => r.status === "fulfilled").length;
    expect(ok).toBe(30);
    expect(await getQuotaUsage(ctx, "triagem-ia", "triagens")).toBe(30);
  });

  it("recusa consumo de módulo desligado e de cota não declarada", async () => {
    await prisma.organizationModule.create({
      data: {
        organizationId: ctx.organizationId,
        moduleKey: "triagem-ia",
        enabled: false,
        reason: "teste",
      },
    });
    await expect(consumeQuota(ctx, "triagem-ia", "triagens")).rejects.toBeInstanceOf(
      ModuleDisabledError,
    );
    await expect(consumeQuota(ctx, "core", "inexistente")).rejects.toThrow(/não declarada/);
  });
});
