// Isolamento por empresa (issue #7). Um cliente Prisma "com empresa" injeta organizationId
// em toda leitura e escrita dos modelos da empresa, para que um esquecimento no código
// não vaze dados de uma empresa para outra.
//
// Limites conhecidos (use o cliente sem empresa só em código de plataforma revisado):
// - escritas aninhadas (ex.: job.create com pipelineStages.create) não passam pela extensão:
//   informe o organizationId nelas;
// - $queryRaw e $executeRaw não são filtrados.

import type { PrismaClient } from "./generated/prisma/client";

/** Modelos com organizationId. O teste tenant.test.ts confere esta lista contra o schema. */
export const TENANT_MODELS = [
  "Membership",
  "Invitation",
  "Job",
  "PipelineStage",
  "Candidate",
  "Application",
  "ApplicationComment",
  "LgpdAuditLog",
  "ApplicationScreening",
  "CandidateEmbedding",
  "OrganizationModule",
  "QuotaUsage",
] as const;

export type TenantModel = (typeof TENANT_MODELS)[number];

const tenantModels = new Set<string>(TENANT_MODELS);

export class TenantViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantViolationError";
  }
}

type Args = Record<string, unknown> & { where?: unknown; data?: unknown; create?: unknown };

function scopeWhere(where: unknown, organizationId: string): Record<string, unknown> {
  return where ? { AND: [where, { organizationId }] } : { organizationId };
}

/**
 * Em consultas por chave única, o Prisma aceita filtros extras. Usamos AND para não
 * sobrescrever um filtro que já esteja na consulta.
 */
function scopeUniqueWhere(where: unknown, filter: Record<string, string>): Record<string, unknown> {
  const record = (where ?? {}) as Record<string, unknown>;
  const existing =
    record.AND === undefined ? [] : Array.isArray(record.AND) ? record.AND : [record.AND];
  return { ...record, AND: [...existing, filter] };
}

function scopeData(data: unknown, organizationId: string, model: string): Record<string, unknown> {
  const record = (data ?? {}) as Record<string, unknown>;
  if ("organization" in record) {
    throw new TenantViolationError(
      `${model}: não use "organization" na escrita; a empresa vem do contexto.`,
    );
  }
  if (record.organizationId !== undefined && record.organizationId !== organizationId) {
    throw new TenantViolationError(`${model}: tentativa de gravar dados em outra empresa.`);
  }
  return { ...record, organizationId };
}

function guardUpdateData(data: unknown, organizationId: string, model: string): unknown {
  const record = (data ?? {}) as Record<string, unknown>;
  if ("organization" in record) {
    throw new TenantViolationError(`${model}: não é permitido trocar a empresa de um registro.`);
  }
  const value = record.organizationId;
  if (value !== undefined && value !== organizationId) {
    throw new TenantViolationError(`${model}: não é permitido trocar a empresa de um registro.`);
  }
  return data;
}

/** Aplica a empresa aos argumentos de uma operação. Exportada para teste. */
export function scopeArgs(
  model: string,
  operation: string,
  rawArgs: unknown,
  organizationId: string,
): Args {
  const args = { ...((rawArgs ?? {}) as Args) };

  if (model === "Organization") {
    // A empresa só enxerga a si mesma e não cria outras.
    switch (operation) {
      case "create":
      case "createMany":
      case "createManyAndReturn":
      case "upsert":
      case "delete":
      case "deleteMany":
        throw new TenantViolationError(`Organization.${operation} não é permitido com empresa.`);
      case "findUnique":
      case "findUniqueOrThrow":
      case "update":
        return { ...args, where: scopeUniqueWhere(args.where, { id: organizationId }) };
      default: {
        const own = { id: organizationId };
        return { ...args, where: args.where ? { AND: [args.where, own] } : own };
      }
    }
  }

  if (!tenantModels.has(model)) return args;

  switch (operation) {
    case "findUnique":
    case "findUniqueOrThrow":
    case "delete":
      return { ...args, where: scopeUniqueWhere(args.where, { organizationId }) };
    case "update":
      return {
        ...args,
        where: scopeUniqueWhere(args.where, { organizationId }),
        data: guardUpdateData(args.data, organizationId, model),
      };
    case "upsert":
      return {
        ...args,
        where: scopeUniqueWhere(args.where, { organizationId }),
        create: scopeData(args.create, organizationId, model),
        update: guardUpdateData(args.update, organizationId, model),
      };
    case "create":
      return { ...args, data: scopeData(args.data, organizationId, model) };
    case "createMany":
    case "createManyAndReturn": {
      const data = Array.isArray(args.data) ? args.data : [args.data];
      return { ...args, data: data.map((d) => scopeData(d, organizationId, model)) };
    }
    case "updateMany":
    case "updateManyAndReturn":
      return {
        ...args,
        where: scopeWhere(args.where, organizationId),
        data: guardUpdateData(args.data, organizationId, model),
      };
    case "findFirst":
    case "findFirstOrThrow":
    case "findMany":
    case "count":
    case "aggregate":
    case "groupBy":
    case "deleteMany":
      return { ...args, where: scopeWhere(args.where, organizationId) };
    default:
      throw new TenantViolationError(`${model}.${operation} não é suportado com empresa.`);
  }
}

/** Cliente Prisma restrito a uma empresa. Use em todo código de produto. */
export function withOrganization(prisma: PrismaClient, organizationId: string) {
  if (!organizationId) throw new TenantViolationError("organizationId vazio.");
  return prisma.$extends({
    name: "plugse-tenant",
    query: {
      $allModels: {
        $allOperations({ model, operation, args, query }) {
          return query(scopeArgs(model, operation, args, organizationId) as typeof args);
        },
      },
    },
  });
}

export type TenantPrismaClient = ReturnType<typeof withOrganization>;
