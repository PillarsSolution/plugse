import "server-only";
import { getPrisma } from "@plugse/db";
import {
  consumeQuota as consume,
  getEntitlements as load,
  requireModule as require_,
} from "@plugse/platform";
import { registry } from "@/modules";
import { getOrgContext } from "./org-context";

// Atalhos com o registro do app e a empresa ativa da requisição (getOrgContext).
const ctx = async () => ({
  prisma: getPrisma(),
  registry,
  organizationId: (await getOrgContext()).organizationId,
});

export const getEntitlements = async () => load(await ctx());
export const requireModule = async (moduleKey: string) => require_(await ctx(), moduleKey);
export const consumeQuota = async (moduleKey: string, quota: string, amount?: number) =>
  consume(await ctx(), moduleKey, quota, amount);
