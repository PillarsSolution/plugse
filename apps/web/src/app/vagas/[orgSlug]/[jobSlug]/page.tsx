import { getPrisma } from "@plugse/db";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { appUrl } from "@/lib/app-url";
import { PaginaVagaPublica } from "@/modules/core/vagas/componentes-publicos/pagina-vaga-publica";
import { jobShortPath } from "@/modules/core/vagas/link-curto";
import { getPublicJob, isPrefetchRequest, recordPublicJobView } from "@/modules/core/vagas/publica";

const loadOpenJob = cache((orgSlug: string, jobSlug: string) =>
  getPublicJob(getPrisma(), orgSlug, jobSlug),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string; jobSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug, jobSlug } = await params;
  const job = await loadOpenJob(orgSlug, jobSlug);
  if (!job) return { title: "Vaga não encontrada | Plugse" };

  return {
    title: `${job.title} em ${job.company.displayName} | Plugse`,
    description: job.description.slice(0, 160),
    alternates: {
      canonical: appUrl(`/vagas/${encodeURIComponent(orgSlug)}/${encodeURIComponent(job.slug)}`),
    },
  };
}

export default async function VagaPublicaPage({
  params,
}: {
  params: Promise<{ orgSlug: string; jobSlug: string }>;
}) {
  const { orgSlug, jobSlug } = await params;
  const job = await loadOpenJob(orgSlug, jobSlug);
  if (!job) notFound();

  const reqHeaders = await headers();
  if (!isPrefetchRequest(reqHeaders)) {
    await recordPublicJobView(getPrisma(), job.id);
  }

  const normalizedOrg = orgSlug.trim().toLowerCase();
  return (
    <PaginaVagaPublica
      job={job}
      canonicalUrl={appUrl(
        `/vagas/${encodeURIComponent(normalizedOrg)}/${encodeURIComponent(job.slug)}`,
      )}
      shortUrl={appUrl(jobShortPath(job.shortCode))}
      careerPageHref={`/vagas/${encodeURIComponent(normalizedOrg)}`}
    />
  );
}
