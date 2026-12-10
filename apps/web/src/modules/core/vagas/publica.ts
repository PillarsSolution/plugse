// Projeção pública de vagas (issue #12, usada pelas páginas públicas da issue #14).
// Garante que vagas confidenciais nunca exponham nome ou logo da empresa, e que
// faixas salariais marcadas para ocultar não saiam no payload público.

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
 * Busca uma vaga publicada para exibição pública.
 * Se a vaga não estiver publicada, retorna null. Se for confidencial, oculta nome e logo da empresa.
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
    },
  });
  if (!job) return null;

  return toPublicJob(job, org);
}

/**
 * Lista as vagas publicadas na página pública de carreiras da empresa.
 * Vagas confidenciais não aparecem na vitrine nominal da empresa para não revelar sua autoria.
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
