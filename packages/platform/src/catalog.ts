// Catálogo inicial de módulos por plano (tabela do plano de desenvolvimento e ADR-001).
// Depois de semeado, o catálogo vive no banco: mudar o que um plano inclui é dado, não deploy.
import type { PlanTier, PrismaClient } from "@plugse/db";
import type { Limits } from "./entitlements";

export interface CatalogEntry {
  moduleKey: string;
  limits: Record<PlanTier, Limits | false>; // false = desligado no plano
}

const ALL = null;

export const DEFAULT_PLAN_CATALOG: readonly CatalogEntry[] = [
  {
    moduleKey: "core",
    limits: {
      START: { vagasAtivas: 1 },
      ESSENCIAL: { vagasAtivas: 5 },
      PRO_IA: { vagasAtivas: ALL },
      SCALE_BPO: { vagasAtivas: ALL },
    },
  },
  {
    moduleKey: "triagem-ia",
    limits: {
      START: { triagens: 30 },
      ESSENCIAL: { triagens: 150 },
      PRO_IA: { triagens: ALL },
      SCALE_BPO: { triagens: ALL },
    },
  },
  {
    moduleKey: "feedback-auto",
    limits: { START: false, ESSENCIAL: {}, PRO_IA: {}, SCALE_BPO: {} },
  },
  // Módulos das fases 2 e 3: já no catálogo, só têm efeito quando existirem no código.
  { moduleKey: "multipost", limits: { START: false, ESSENCIAL: false, PRO_IA: {}, SCALE_BPO: {} } },
  {
    moduleKey: "banco-talentos",
    limits: { START: false, ESSENCIAL: {}, PRO_IA: {}, SCALE_BPO: {} },
  },
  {
    moduleKey: "agendamento",
    limits: { START: false, ESSENCIAL: false, PRO_IA: {}, SCALE_BPO: {} },
  },
  {
    moduleKey: "scorecards",
    limits: { START: false, ESSENCIAL: false, PRO_IA: {}, SCALE_BPO: {} },
  },
  {
    moduleKey: "onboarding",
    limits: { START: false, ESSENCIAL: false, PRO_IA: {}, SCALE_BPO: {} },
  },
  { moduleKey: "whatsapp", limits: { START: false, ESSENCIAL: false, PRO_IA: {}, SCALE_BPO: {} } },
  { moduleKey: "bpo", limits: { START: false, ESSENCIAL: false, PRO_IA: false, SCALE_BPO: {} } },
];

const PLANS: readonly PlanTier[] = ["START", "ESSENCIAL", "PRO_IA", "SCALE_BPO"];

/** Grava o catálogo no banco. Só cria o que falta: não sobrescreve ajustes feitos depois. */
export async function seedPlanCatalog(
  prisma: PrismaClient,
  catalog: readonly CatalogEntry[] = DEFAULT_PLAN_CATALOG,
): Promise<number> {
  let created = 0;
  for (const entry of catalog) {
    for (const plan of PLANS) {
      const limits = entry.limits[plan];
      // skipDuplicates (ON CONFLICT DO NOTHING): idempotente e seguro quando dois processos
      // semeiam o mesmo banco ao mesmo tempo, como os testes de pacotes rodando em paralelo no CI.
      const { count } = await prisma.planModule.createMany({
        data: [
          {
            plan,
            moduleKey: entry.moduleKey,
            enabled: limits !== false,
            limits: limits === false ? {} : limits,
          },
        ],
        skipDuplicates: true,
      });
      created += count;
    }
  }
  return created;
}
