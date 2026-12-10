// Projeção e consultas públicas de vagas (issues #12 e #14).
// Garante que vagas confidenciais nunca exponham nome, logo ou slug da empresa:
// - /vagas/[orgSlug] e /vagas/[orgSlug]/[jobSlug] só retornam vagas não confidenciais;
// - vagas confidenciais são servidas exclusivamente em /vaga/[shortCode].

import type { PrismaClient } from "@plugse/db";
import {
  CONFIDENTIAL_COMPANY_LABEL,
  parseScreeningQuestions,
  type ContractRegime,
  type ScreeningQuestion,
  type WorkMode,
  type WorkSchedule,
} from "./catalogo";

export interface PublicCompanyView {
  name: string | null;
  logoUrl: string | null;
  displayName: string;
  isConfidential: boolean;
}

export interface PublicJobView {
  id: string;
  slug: string;
  shortCode: string;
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
  publishedAt: Date | null;
  company: PublicCompanyView;
}

export interface PublicJobSource {
  id: string;
  slug: string;
  shortCode: string;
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
  screeningQuestions: unknown;
  publishedAt: Date | null;
}

export interface PublicOrganizationSource {
  name: string;
  logoUrl: string | null;
}

/** Oculta nome e logo da empresa quando a vaga é confidencial. */
export function toPublicCompany(
  organization: PublicOrganizationSource,
  isConfidential: boolean,
): PublicCompanyView {
  if (isConfidential) {
    return {
      name: null,
      logoUrl: null,
      displayName: CONFIDENTIAL_COMPANY_LABEL,
      isConfidential: true,
    };
  }
  return {
    name: organization.name,
    logoUrl: organization.logoUrl,
    displayName: organization.name,
    isConfidential: false,
  };
}

/** Converte uma vaga do banco para a visão pública segura (sem vazar empresa confidencial ou salário oculto). */
export function toPublicJob(
  job: PublicJobSource,
  organization: PublicOrganizationSource,
): PublicJobView {
  return {
    id: job.id,
    slug: job.slug,
    shortCode: job.shortCode,
    title: job.title,
    description: job.description,
    department: job.department,
    city: job.city,
    state: job.state,
    workMode: job.workMode,
    regime: job.regime,
    schedule: job.schedule,
    salaryMin: job.showSalary ? job.salaryMin : null,
    salaryMax: job.showSalary ? job.salaryMax : null,
    showSalary: job.showSalary,
    benefits: [...job.benefits],
    isConfidential: job.isConfidential,
    screeningQuestions: parseScreeningQuestions(job.screeningQuestions),
    publishedAt: job.publishedAt,
    company: toPublicCompany(organization, job.isConfidential),
  };
}

/**
 * Busca uma vaga publicada e NÃO confidencial pelo endereço `/vagas/[orgSlug]/[jobSlug]`.
 * Vagas confidenciais retornam `null` aqui para que o endereço com o slug da empresa
 * nunca revele quem está contratando (elas respondem apenas em `/vaga/[shortCode]`).
 */
export async function getPublicJob(
  prisma: PrismaClient,
  orgSlug: string,
  jobSlug: string,
): Promise<PublicJobView | null> {
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug.trim().toLowerCase() },
    select: { id: true, name: true, logoUrl: true },
  });
  if (!org) return null;

  const job = await prisma.job.findFirst({
    where: {
      organizationId: org.id,
      slug: jobSlug.trim().toLowerCase(),
      status: "PUBLISHED",
      isConfidential: false,
    },
  });
  if (!job) return null;

  return toPublicJob(job, org);
}

export type ShortCodeResolution =
  | { kind: "confidential"; job: PublicJobView }
  | { kind: "redirect"; destinationPath: string; job: PublicJobView };

/**
 * Resolve o link curto `/vaga/[code]`:
 * - se a vaga for confidencial, renderiza direto sem redirecionar (mantendo o slug da empresa oculto);
 * - se a vaga for aberta, aponta para a URL canônica `/vagas/[orgSlug]/[jobSlug]`.
 */
export async function resolvePublicJobByShortCode(
  prisma: PrismaClient,
  shortCode: string,
): Promise<ShortCodeResolution | null> {
  const code = shortCode.trim();
  if (!code) return null;

  const job = await prisma.job.findUnique({
    where: { shortCode: code },
    include: {
      organization: { select: { name: true, slug: true, logoUrl: true } },
    },
  });
  if (!job || job.status !== "PUBLISHED") return null;

  const publicJob = toPublicJob(job, job.organization);
  if (job.isConfidential) {
    return { kind: "confidential", job: publicJob };
  }
  return {
    kind: "redirect",
    destinationPath: `/vagas/${job.organization.slug}/${job.slug}`,
    job: publicJob,
  };
}

/** Dados mínimos para geração do PNG do QR Code de uma vaga publicada. */
export async function getPublishedJobForQr(
  prisma: PrismaClient,
  shortCode: string,
): Promise<{ shortCode: string; slug: string; isConfidential: boolean } | null> {
  const code = shortCode.trim();
  if (!code) return null;

  const job = await prisma.job.findUnique({
    where: { shortCode: code },
    select: { shortCode: true, slug: true, status: true, isConfidential: true },
  });
  if (!job || job.status !== "PUBLISHED") return null;

  return {
    shortCode: job.shortCode,
    slug: job.slug,
    isConfidential: job.isConfidential,
  };
}

/**
 * Lista as vagas publicadas na página pública de carreiras da empresa (`/vagas/[orgSlug]`).
 * Vagas confidenciais ficam de fora para não revelar sua autoria.
 */
export async function listPublicCareerJobs(
  prisma: PrismaClient,
  orgSlug: string,
): Promise<{
  company: { name: string; slug: string; logoUrl: string | null };
  jobs: PublicJobView[];
} | null> {
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug.trim().toLowerCase() },
    select: { id: true, name: true, slug: true, logoUrl: true },
  });
  if (!org) return null;

  const jobs = await prisma.job.findMany({
    where: {
      organizationId: org.id,
      status: "PUBLISHED",
      isConfidential: false,
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });

  return {
    company: { name: org.name, slug: org.slug, logoUrl: org.logoUrl },
    jobs: jobs.map((j) => toPublicJob(j, org)),
  };
}

export interface HeaderReader {
  get(name: string): string | null;
}

/** Identifica requisições de pré-carregamento (prefetch) do roteador para não inflar visualizações. */
export function isPrefetchRequest(headers: HeaderReader): boolean {
  if (headers.get("next-router-prefetch") !== null) return true;
  const purpose = (headers.get("purpose") ?? headers.get("sec-purpose") ?? "").toLowerCase();
  return purpose.includes("prefetch");
}

/**
 * Soma 1 visualização de forma atômica na vaga publicada sem alterar `updatedAt`
 * (mantém a ordem de edição no painel do recrutador). SQL cru informa `organizationId` (regra 2).
 */
export async function recordPublicJobView(prisma: PrismaClient, jobId: string): Promise<boolean> {
  const target = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, organizationId: true, status: true },
  });
  if (!target || target.status !== "PUBLISHED") return false;

  const updated = await prisma.$executeRaw`
    UPDATE jobs
    SET "viewsCount" = "viewsCount" + 1
    WHERE id = ${target.id}
      AND "organizationId" = ${target.organizationId}
      AND status = 'PUBLISHED'`;
  return updated > 0;
}
