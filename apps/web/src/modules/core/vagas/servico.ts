// Regras e operações de cadastro de vagas (M1, issue #12).
// Toda função recebe o Prisma restrito à empresa (TenantPrismaClient, issue #7) e os direitos
// efetivos (Entitlements, ADR-001) por parâmetro, facilitando testes isolados.

import { Prisma, type TenantPrismaClient } from "@plugse/db";
import { getLimit, type Entitlements } from "@plugse/platform/entitlements";
import type { Actor } from "@/modules/core/equipe/servico";
import { slugify } from "@/modules/core/equipe/slug";
import {
  canManageJobs,
  DEFAULT_KANBAN_STAGES,
  isBrazilianState,
  isContractRegime,
  isScreeningQuestionType,
  isWorkMode,
  isWorkSchedule,
  type ContractRegime,
  type JobStatus,
  type ScreeningQuestion,
  type WorkMode,
  type WorkSchedule,
} from "./catalogo";
import { activeJobsLimitMessage, JobError } from "./erros";
import { generateShortCode } from "./link-curto";

export interface JobInput {
  title: string;
  description: string;
  department?: string | null;
  city?: string | null;
  state?: string | null;
  workMode?: WorkMode;
  regime?: ContractRegime;
  schedule?: WorkSchedule;
  salaryMin?: number | null;
  salaryMax?: number | null;
  showSalary?: boolean;
  benefits?: readonly string[];
  isConfidential?: boolean;
  screeningQuestions?: readonly ScreeningQuestion[];
}

export interface NormalizedJobData {
  title: string;
  description: string;
  department: string | null;
  city: string | null;
  state: string | null;
  workMode: WorkMode;
  regime: ContractRegime;
  schedule: WorkSchedule;
  salaryMin: number | null;
  salaryMax: number | null;
  showSalary: boolean;
  benefits: string[];
  isConfidential: boolean;
  screeningQuestions: ScreeningQuestion[];
}

/**
 * Limite efetivo de vagas publicadas simultaneamente (`core.vagasAtivas`).
 * `null` = ilimitado; `undefined` no plano = 0 (sem acesso, conforme ADR-001).
 */
export function resolveActiveJobsLimit(entitlements: Entitlements): number | null {
  const limit = getLimit(entitlements, "core", "vagasAtivas");
  if (limit === null) return null;
  if (limit === undefined) return 0;
  return Math.max(0, Math.floor(limit));
}

function cleanOptionalText(value: string | null | undefined, maxLen: number, label: string) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  if (trimmed.length > maxLen) {
    throw new JobError("INVALID_INPUT", `${label} deve ter no máximo ${maxLen} caracteres.`);
  }
  return trimmed;
}

function cleanSalary(value: number | null | undefined, label: string): number | null {
  if (value === null || value === undefined) return null;
  if (!Number.isFinite(value) || !Number.isInteger(value) || value <= 0) {
    throw new JobError("INVALID_INPUT", `${label} deve ser um valor inteiro positivo em reais.`);
  }
  if (value > 1_000_000) {
    throw new JobError("INVALID_INPUT", `${label} acima do limite permitido.`);
  }
  return value;
}

export function validateJobInput(input: JobInput): NormalizedJobData {
  const title = input.title.trim();
  if (title.length < 3) {
    throw new JobError("INVALID_INPUT", "Informe um título com pelo menos 3 caracteres.");
  }
  if (title.length > 120) {
    throw new JobError("INVALID_INPUT", "O título deve ter no máximo 120 caracteres.");
  }

  const description = input.description.trim();
  if (description.length < 10) {
    throw new JobError("INVALID_INPUT", "Descreva a vaga com pelo menos 10 caracteres.");
  }

  const department = cleanOptionalText(input.department, 80, "O departamento");
  const city = cleanOptionalText(input.city, 80, "A cidade");

  const rawState = input.state?.trim().toUpperCase() ?? "";
  let state: string | null = null;
  if (rawState) {
    if (!isBrazilianState(rawState)) {
      throw new JobError("INVALID_INPUT", "Selecione uma UF válida (duas letras).");
    }
    state = rawState;
  }

  const workMode = input.workMode ?? "ON_SITE";
  if (!isWorkMode(workMode)) {
    throw new JobError("INVALID_INPUT", "Escolha um modelo de trabalho válido.");
  }

  const regime = input.regime ?? "CLT";
  if (!isContractRegime(regime)) {
    throw new JobError("INVALID_INPUT", "Escolha um regime de contratação válido.");
  }

  const schedule = input.schedule ?? "INTEGRAL";
  if (!isWorkSchedule(schedule)) {
    throw new JobError("INVALID_INPUT", "Escolha uma jornada válida.");
  }

  const salaryMin = cleanSalary(input.salaryMin, "O salário mínimo");
  const salaryMax = cleanSalary(input.salaryMax, "O salário máximo");
  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    throw new JobError("INVALID_INPUT", "O salário mínimo não pode ser maior que o máximo.");
  }

  const showSalary = input.showSalary ?? true;
  const isConfidential = input.isConfidential ?? false;

  const seenBenefits = new Set<string>();
  const benefits: string[] = [];
  for (const raw of input.benefits ?? []) {
    const item = raw.trim();
    if (!item || seenBenefits.has(item)) continue;
    if (item.length > 60) {
      throw new JobError("INVALID_INPUT", "Cada benefício deve ter no máximo 60 caracteres.");
    }
    seenBenefits.add(item);
    benefits.push(item);
  }

  const rawQuestions = input.screeningQuestions ?? [];
  if (rawQuestions.length > 15) {
    throw new JobError("INVALID_INPUT", "Inclua no máximo 15 perguntas rápidas por vaga.");
  }
  const screeningQuestions: ScreeningQuestion[] = [];
  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i]!;
    const pergunta = q.pergunta.trim();
    if (!pergunta) continue;
    if (pergunta.length > 240) {
      throw new JobError(
        "INVALID_INPUT",
        "Cada pergunta rápida deve ter no máximo 240 caracteres.",
      );
    }
    if (!isScreeningQuestionType(q.tipo)) {
      throw new JobError("INVALID_INPUT", "Tipo de pergunta rápida inválido.");
    }
    const id = q.id.trim() || `q-${i + 1}`;
    screeningQuestions.push({ id, pergunta, tipo: q.tipo });
  }

  return {
    title,
    description,
    department,
    city,
    state,
    workMode,
    regime,
    schedule,
    salaryMin,
    salaryMax,
    showSalary,
    benefits,
    isConfidential,
    screeningQuestions,
  };
}

function assertCanManage(actor: Actor) {
  if (!canManageJobs(actor.role)) throw new JobError("FORBIDDEN");
}

function toQuestionsJson(
  questions: readonly ScreeningQuestion[],
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (questions.length === 0) return Prisma.DbNull;
  return questions.map((q) => ({ id: q.id, pergunta: q.pergunta, tipo: q.tipo }));
}

type TxClient = Parameters<Parameters<TenantPrismaClient["$transaction"]>[0]>[0];

async function nextAvailableJobSlug(tx: TxClient, title: string): Promise<string> {
  const base = slugify(title) || "vaga";
  const existing = await tx.job.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const taken = new Set(existing.map((j) => j.slug));
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix++;
  return `${base}-${suffix}`;
}

async function lockOrganizationRow(tx: TxClient, organizationId: string) {
  // Serializa publicações concorrentes da mesma empresa (SQL cru informa organizationId: regra 2).
  await tx.$executeRaw`SELECT id FROM organizations WHERE id = ${organizationId} FOR UPDATE`;
}

async function assertActiveJobSlot(
  tx: TxClient,
  entitlements: Entitlements,
  excludeJobId?: string,
) {
  const limit = resolveActiveJobsLimit(entitlements);
  if (limit === null) return;
  const activeCount = await tx.job.count({
    where: {
      status: "PUBLISHED",
      ...(excludeJobId ? { id: { not: excludeJobId } } : {}),
    },
  });
  if (activeCount >= limit) {
    throw new JobError("ACTIVE_JOBS_LIMIT_REACHED", activeJobsLimitMessage(limit));
  }
}

export interface CreateJobOptions {
  publish?: boolean;
  entitlements?: Entitlements;
  now?: Date;
}

/** Cria uma vaga (em rascunho ou já publicada) com as 6 etapas padrão do Kanban. */
export async function createJob(
  db: TenantPrismaClient,
  actor: Actor,
  input: JobInput,
  options: CreateJobOptions = {},
) {
  assertCanManage(actor);
  const data = validateJobInput(input);
  const publish = options.publish ?? false;
  const now = options.now ?? new Date();

  if (publish && !options.entitlements) {
    throw new Error("Direitos do plano são obrigatórios para publicar uma vaga.");
  }

  return db.$transaction(async (tx) => {
    if (publish && options.entitlements) {
      await lockOrganizationRow(tx, actor.organizationId);
      await assertActiveJobSlot(tx, options.entitlements);
    }
    const slug = await nextAvailableJobSlug(tx, data.title);
    const shortCode = generateShortCode();

    return tx.job.create({
      data: {
        organizationId: actor.organizationId,
        title: data.title,
        slug,
        shortCode,
        description: data.description,
        department: data.department,
        city: data.city,
        state: data.state,
        workMode: data.workMode,
        regime: data.regime,
        schedule: data.schedule,
        salaryMin: data.salaryMin,
        salaryMax: data.salaryMax,
        showSalary: data.showSalary,
        benefits: data.benefits,
        isConfidential: data.isConfidential,
        screeningQuestions: toQuestionsJson(data.screeningQuestions),
        status: publish ? "PUBLISHED" : "DRAFT",
        publishedAt: publish ? now : null,
        // Escrita aninhada não passa pela extensão do Prisma: organizationId explícito (regra 2).
        pipelineStages: {
          create: DEFAULT_KANBAN_STAGES.map((stage, order) => ({
            organizationId: actor.organizationId,
            name: stage.name,
            type: stage.type,
            order,
          })),
        },
      },
      include: {
        pipelineStages: { orderBy: { order: "asc" } },
      },
    });
  });
}

/** Edita os campos cadastrais de uma vaga (não encerrada). */
export async function updateJob(
  db: TenantPrismaClient,
  actor: Actor,
  jobId: string,
  input: JobInput,
) {
  assertCanManage(actor);
  const data = validateJobInput(input);

  const existing = await db.job.findFirst({
    where: { id: jobId },
    select: { id: true, status: true },
  });
  if (!existing) throw new JobError("JOB_NOT_FOUND");
  if (existing.status === "CLOSED") throw new JobError("JOB_CLOSED");

  return db.job.update({
    where: { id: existing.id },
    data: {
      title: data.title,
      description: data.description,
      department: data.department,
      city: data.city,
      state: data.state,
      workMode: data.workMode,
      regime: data.regime,
      schedule: data.schedule,
      salaryMin: data.salaryMin,
      salaryMax: data.salaryMax,
      showSalary: data.showSalary,
      benefits: data.benefits,
      isConfidential: data.isConfidential,
      screeningQuestions: toQuestionsJson(data.screeningQuestions),
    },
  });
}

/** Publica (ou republica) uma vaga respeitando o limite de vagas ativas do plano. */
export async function publishJob(
  db: TenantPrismaClient,
  actor: Actor,
  jobId: string,
  entitlements: Entitlements,
  now: Date = new Date(),
) {
  assertCanManage(actor);

  return db.$transaction(async (tx) => {
    await lockOrganizationRow(tx, actor.organizationId);

    const existing = await tx.job.findFirst({ where: { id: jobId } });
    if (!existing) throw new JobError("JOB_NOT_FOUND");
    if (existing.status === "CLOSED") throw new JobError("JOB_CLOSED");
    if (existing.status === "PUBLISHED") return existing;

    await assertActiveJobSlot(tx, entitlements, existing.id);

    return tx.job.update({
      where: { id: existing.id },
      data: {
        status: "PUBLISHED",
        publishedAt: existing.publishedAt ?? now,
      },
    });
  });
}

/** Pausa uma vaga publicada (liberando a posição no limite de vagas ativas do plano). */
export async function pauseJob(db: TenantPrismaClient, actor: Actor, jobId: string) {
  assertCanManage(actor);

  const existing = await db.job.findFirst({ where: { id: jobId } });
  if (!existing) throw new JobError("JOB_NOT_FOUND");
  if (existing.status === "CLOSED") throw new JobError("JOB_CLOSED");
  if (existing.status === "PAUSED") return existing;
  if (existing.status !== "PUBLISHED") {
    throw new JobError("INVALID_STATUS_TRANSITION", "Só vagas publicadas podem ser pausadas.");
  }

  return db.job.update({
    where: { id: existing.id },
    data: { status: "PAUSED" },
  });
}

/** Encerra uma vaga definitivamente (liberando a posição caso estivesse publicada). */
export async function closeJob(db: TenantPrismaClient, actor: Actor, jobId: string) {
  assertCanManage(actor);

  const existing = await db.job.findFirst({ where: { id: jobId } });
  if (!existing) throw new JobError("JOB_NOT_FOUND");
  if (existing.status === "CLOSED") return existing;

  return db.job.update({
    where: { id: existing.id },
    data: { status: "CLOSED" },
  });
}

export async function getOrganizationJob(db: TenantPrismaClient, jobId: string) {
  return db.job.findFirst({
    where: { id: jobId },
    include: {
      pipelineStages: { orderBy: { order: "asc" } },
      _count: { select: { applications: true } },
    },
  });
}

export async function listOrganizationJobs(db: TenantPrismaClient, statusFilter?: JobStatus) {
  const all = await db.job.findMany({
    orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { applications: true } },
    },
  });

  const counts: Record<JobStatus | "ALL", number> = {
    ALL: all.length,
    PUBLISHED: 0,
    DRAFT: 0,
    PAUSED: 0,
    CLOSED: 0,
  };
  for (const job of all) counts[job.status]++;

  const jobs = statusFilter ? all.filter((j) => j.status === statusFilter) : all;
  return { jobs, counts };
}
