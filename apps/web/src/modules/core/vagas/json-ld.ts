// Dados estruturados JSON-LD JobPosting para indexação do Google Jobs (issue #14).
// Respeita confidencialidade da empresa e ocultação de salário.

import { CONFIDENTIAL_COMPANY_LABEL, type ContractRegime, type WorkSchedule } from "./catalogo";
import type { PublicJobView } from "./publica";

export type GoogleEmploymentType =
  "FULL_TIME" | "PART_TIME" | "CONTRACTOR" | "TEMPORARY" | "INTERN";

export function mapEmploymentType(
  regime: ContractRegime,
  schedule: WorkSchedule,
): GoogleEmploymentType {
  switch (regime) {
    case "PJ":
    case "FREELANCER":
      return "CONTRACTOR";
    case "ESTAGIO":
    case "TRAINEE":
      return "INTERN";
    case "TEMPORARIO":
      return "TEMPORARY";
    case "CLT":
    case "AUTONOMO":
    case "COOPERADO":
      return schedule === "PARCIAL" ? "PART_TIME" : "FULL_TIME";
  }
}

export function buildJobPostingJsonLd(
  job: PublicJobView,
  canonicalUrl: string,
): Record<string, unknown> {
  const hiringOrganization: Record<string, unknown> = job.isConfidential
    ? {
        "@type": "Organization",
        name: CONFIDENTIAL_COMPANY_LABEL,
      }
    : {
        "@type": "Organization",
        name: job.company.displayName,
        ...(job.company.logoUrl ? { logo: job.company.logoUrl } : {}),
      };

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    url: canonicalUrl,
    datePosted: (job.publishedAt ?? new Date()).toISOString(),
    employmentType: mapEmploymentType(job.regime, job.schedule),
    directApply: true,
    identifier: {
      "@type": "PropertyValue",
      value: job.shortCode,
    },
    hiringOrganization,
  };

  if (job.workMode === "REMOTE") {
    jsonLd.jobLocationType = "TELECOMMUTE";
    jsonLd.applicantLocationRequirements = {
      "@type": "Country",
      name: "BR",
    };
  }

  if (job.workMode !== "REMOTE" || job.city || job.state) {
    jsonLd.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...(job.city ? { addressLocality: job.city } : {}),
        ...(job.state ? { addressRegion: job.state } : {}),
        addressCountry: "BR",
      },
    };
  }

  if (job.showSalary && (job.salaryMin !== null || job.salaryMax !== null)) {
    const value: Record<string, unknown> = {
      "@type": "QuantitativeValue",
      unitText: "MONTH",
    };
    if (job.salaryMin !== null) value.minValue = job.salaryMin;
    if (job.salaryMax !== null) value.maxValue = job.salaryMax;
    if (job.salaryMin !== null && job.salaryMin === job.salaryMax) {
      value.value = job.salaryMin;
    }
    jsonLd.baseSalary = {
      "@type": "MonetaryAmount",
      currency: "BRL",
      value,
    };
  }

  if (job.benefits.length > 0) {
    jsonLd.jobBenefits = job.benefits.join(", ");
  }

  return jsonLd;
}

/** Serializa JSON-LD escapando `<` para evitar quebra de tag `<script>`. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
