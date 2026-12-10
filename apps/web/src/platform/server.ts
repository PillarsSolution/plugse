import "server-only";
import { getPrisma } from "@plugse/db";
import {
  consumeQuota as consume,
  getEntitlements as load,
  requireModule as require_,
} from "@plugse/platform";
import { registry } from "@/modules";

// Atalhos com o registro do app. O organizationId virá do contexto da empresa (issue #7).
const ctx = (organizationId: string) => ({ prisma: getPrisma(), registry, organizationId });

export const getEntitlements = (organizationId: string) => load(ctx(organizationId));
export const requireModule = (organizationId: string, moduleKey: string) =>
  require_(ctx(organizationId), moduleKey);
export const consumeQuota = (
  organizationId: string,
  moduleKey: string,
  quota: string,
  amount?: number,
) => consume(ctx(organizationId), moduleKey, quota, amount);
