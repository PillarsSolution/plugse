// Acesso ao banco: carregar direitos, exigir módulo e consumir cotas.
import type { PrismaClient } from "@plugse/db";
import { type Entitlements, getLimit, isModuleEnabled, resolveEntitlements } from "./entitlements";
import { ModuleDisabledError, QuotaExceededError } from "./errors";
import type { ModuleRegistry, QuotaPeriod } from "./module";

export interface PlatformContext {
  prisma: PrismaClient;
  registry: ModuleRegistry;
  organizationId: string;
  now?: Date;
}

export async function getEntitlements(ctx: PlatformContext): Promise<Entitlements> {
  const org = await ctx.prisma.organization.findUniqueOrThrow({
    where: { id: ctx.organizationId },
    select: { plan: true },
  });
  const [planRows, overrides] = await Promise.all([
    ctx.prisma.planModule.findMany({ where: { plan: org.plan } }),
    ctx.prisma.organizationModule.findMany({ where: { organizationId: ctx.organizationId } }),
  ]);
  return resolveEntitlements({
    registry: ctx.registry,
    organizationId: ctx.organizationId,
    plan: org.plan,
    planRows,
    overrides,
    now: ctx.now,
  });
}

/** Lança ModuleDisabledError se o módulo estiver desligado. Use em server actions, rotas e jobs. */
export function assertModule(ent: Entitlements, moduleKey: string): void {
  if (!isModuleEnabled(ent, moduleKey)) throw new ModuleDisabledError(moduleKey);
}

export async function requireModule(
  ctx: PlatformContext,
  moduleKey: string,
): Promise<Entitlements> {
  const ent = await getEntitlements(ctx);
  assertModule(ent, moduleKey);
  return ent;
}

export function quotaPeriodKey(period: QuotaPeriod, now: Date = new Date()): string {
  if (period === "total") return "total";
  return now.toISOString().slice(0, 7); // AAAA-MM (UTC)
}

/**
 * Consome `amount` da cota de forma atômica. Lança QuotaExceededError sem consumir nada
 * se o limite seria ultrapassado. Retorna o total usado no período.
 */
export async function consumeQuota(
  ctx: PlatformContext,
  moduleKey: string,
  quota: string,
  amount = 1,
): Promise<number> {
  const def = ctx.registry.get(moduleKey)?.quotas?.[quota];
  if (!def) throw new Error(`Cota "${quota}" não declarada no módulo "${moduleKey}"`);

  const ent = await requireModule(ctx, moduleKey);
  const limit = getLimit(ent, moduleKey, quota);
  const max = limit === undefined ? 0 : limit; // cota não configurada no plano = sem acesso
  if (max !== null && amount > max) throw new QuotaExceededError(moduleKey, quota, max);

  const period = quotaPeriodKey(def.period, ctx.now);
  const rows = await ctx.prisma.$queryRaw<{ used: number }[]>`
    INSERT INTO quota_usages (id, "organizationId", "moduleKey", quota, period, used, "updatedAt")
    VALUES (gen_random_uuid(), ${ctx.organizationId}, ${moduleKey}, ${quota}, ${period}, ${amount}, now())
    ON CONFLICT ("organizationId", "moduleKey", quota, period)
    DO UPDATE SET used = quota_usages.used + EXCLUDED.used, "updatedAt" = now()
    WHERE ${max}::int IS NULL OR quota_usages.used + EXCLUDED.used <= ${max}::int
    RETURNING used`;
  const used = rows[0]?.used;
  if (used === undefined) throw new QuotaExceededError(moduleKey, quota, max ?? 0);
  return used;
}

export async function getQuotaUsage(
  ctx: PlatformContext,
  moduleKey: string,
  quota: string,
): Promise<number> {
  const def = ctx.registry.get(moduleKey)?.quotas?.[quota];
  if (!def) throw new Error(`Cota "${quota}" não declarada no módulo "${moduleKey}"`);
  const row = await ctx.prisma.quotaUsage.findUnique({
    where: {
      organizationId_moduleKey_quota_period: {
        organizationId: ctx.organizationId,
        moduleKey,
        quota,
        period: quotaPeriodKey(def.period, ctx.now),
      },
    },
  });
  return row?.used ?? 0;
}
