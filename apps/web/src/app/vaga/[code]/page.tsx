import { getPrisma } from "@plugse/db";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { appUrl } from "@/lib/app-url";
import { PaginaVagaPublica } from "@/modules/core/vagas/componentes-publicos/pagina-vaga-publica";
import { jobShortPath } from "@/modules/core/vagas/link-curto";
import {
  isPrefetchRequest,
  recordPublicJobView,
  resolvePublicJobByShortCode,
} from "@/modules/core/vagas/publica";

const loadByShortCode = cache((code: string) => resolvePublicJobByShortCode(getPrisma(), code));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const resolved = await loadByShortCode(code);
  if (!resolved) return { title: "Vaga não encontrada | Plugse" };

  const { job } = resolved;
  const shortUrl = appUrl(jobShortPath(job.shortCode));
  return {
    title: `${job.title} · ${job.company.displayName} | Plugse`,
    description: job.description.slice(0, 160),
    ...(resolved.kind === "confidential" ? { alternates: { canonical: shortUrl } } : {}),
  };
}

export default async function VagaCurtaOuConfidencialPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const resolved = await loadByShortCode(code);
  if (!resolved) notFound();

  // Vagas abertas redirecionam para /vagas/[orgSlug]/[jobSlug] (a visualização é contada lá).
  if (resolved.kind === "redirect") {
    redirect(resolved.destinationPath);
  }

  // Vagas confidenciais renderizam direto em /vaga/[code] sem expor o slug da empresa na URL.
  const reqHeaders = await headers();
  if (!isPrefetchRequest(reqHeaders)) {
    await recordPublicJobView(getPrisma(), resolved.job.id);
  }

  const shortUrl = appUrl(jobShortPath(resolved.job.shortCode));
  return (
    <PaginaVagaPublica
      job={resolved.job}
      canonicalUrl={shortUrl}
      shortUrl={shortUrl}
      careerPageHref={null}
    />
  );
}
