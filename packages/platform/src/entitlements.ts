// Cálculo dos direitos efetivos de uma empresa: plano + exceções (ADR-001).
// Funções puras e dados serializáveis: seguros para usar em componentes de cliente.
import type { ModuleRegistry } from "./module";

/** Limites por cota. null = ilimitado. */
export type Limits = Record<string, number | null>;

export interface PlanModuleRow {
  moduleKey: string;
  enabled: boolean;
  limits: unknown;
}

export interface OrganizationModuleRow {
  moduleKey: string;
  enabled: boolean;
  limits: unknown;
  expiresAt: Date | null;
}

export type EntitlementSource = "always" | "plan" | "override" | "none";

export interface ModuleEntitlement {
  enabled: boolean;
  limits: Limits;
  source: EntitlementSource;
  /** Preenchido quando o módulo está ligado no plano mas uma dependência não está. */
  blockedBy?: string;
}

export interface Entitlements {
  organizationId: string;
  plan: string;
  modules: Record<string, ModuleEntitlement>;
}

function toLimits(value: unknown): Limits {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Limits = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === null) out[k] = null;
    else if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[k] = Math.floor(v);
  }
  return out;
}

export function resolveEntitlements(input: {
  registry: ModuleRegistry;
  organizationId: string;
  plan: string;
  planRows: readonly PlanModuleRow[];
  overrides: readonly OrganizationModuleRow[];
  now?: Date;
}): Entitlements {
  const now = input.now ?? new Date();
  const planByKey = new Map(input.planRows.map((r) => [r.moduleKey, r]));
  const overrideByKey = new Map(
    input.overrides
      .filter((o) => !o.expiresAt || o.expiresAt.getTime() > now.getTime())
      .map((o) => [o.moduleKey, o]),
  );

  const modules: Record<string, ModuleEntitlement> = {};
  for (const def of input.registry.modules) {
    const planRow = planByKey.get(def.key);
    const override = overrideByKey.get(def.key);
    let limits = toLimits(planRow?.limits);
    let enabled = planRow?.enabled ?? false;
    let source: EntitlementSource = planRow ? "plan" : "none";

    if (override) {
      enabled = override.enabled;
      limits = { ...limits, ...toLimits(override.limits) };
      source = "override";
    }
    if (def.alwaysOn) {
      enabled = true;
      source = override || planRow ? source : "always";
    }
    modules[def.key] = { enabled, limits, source };
  }

  // Um módulo só fica ligado se todas as dependências estiverem ligadas (repete até estabilizar).
  let changed = true;
  while (changed) {
    changed = false;
    for (const def of input.registry.modules) {
      const ent = modules[def.key]!;
      if (!ent.enabled || def.alwaysOn) continue;
      const off = (def.dependsOn ?? []).find((d) => !modules[d]?.enabled);
      if (off) {
        modules[def.key] = { ...ent, enabled: false, blockedBy: off };
        changed = true;
      }
    }
  }

  return { organizationId: input.organizationId, plan: input.plan, modules };
}

export function isModuleEnabled(ent: Entitlements, moduleKey: string): boolean {
  return ent.modules[moduleKey]?.enabled ?? false;
}

/** Limite da cota: número, null (ilimitado) ou undefined (cota não configurada = sem acesso). */
export function getLimit(
  ent: Entitlements,
  moduleKey: string,
  quota: string,
): number | null | undefined {
  const limits = ent.modules[moduleKey]?.limits;
  if (!limits || !(quota in limits)) return undefined;
  return limits[quota];
}
