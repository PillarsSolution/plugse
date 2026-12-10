import { getPrisma } from "@plugse/db";
import { Avatar, Badge, buttonClass, JobCard, Tag, type JobMetaItem } from "@plugse/ui";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  CONTRACT_REGIME_LABEL,
  formatLocationSummary,
  formatSalarySummary,
  WORK_SCHEDULE_LABEL,
} from "@/modules/core/vagas/catalogo";
import s from "@/modules/core/vagas/componentes-publicos/publica.module.css";
import { listPublicCareerJobs } from "@/modules/core/vagas/publica";

const loadCareerPage = cache((orgSlug: string) => listPublicCareerJobs(getPrisma(), orgSlug));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const data = await loadCareerPage(orgSlug);
  if (!data) return { title: "Vagas | Plugse" };
  return {
    title: `Vagas em ${data.company.name} | Plugse`,
    description: `Confira as oportunidades abertas em ${data.company.name} e candidate-se online.`,
  };
}

export default async function CarreirasEmpresaPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const data = await loadCareerPage(orgSlug);
  if (!data) notFound();

  const { company, jobs } = data;

  return (
    <div className={s.page}>
      <header className={s.topbar}>
        <div className={s.topbarInner}>
          <Image
            src="/plugse-logo.svg"
            alt="Plugse"
            width={112}
            height={36}
            style={{ width: "auto", height: 32 }}
            priority
          />
          <Badge tone="success" dot>
            {jobs.length === 1 ? "1 vaga aberta" : `${jobs.length} vagas abertas`}
          </Badge>
        </div>
      </header>

      <main className={s.container}>
        <section className={s.card}>
          <div className={s.companyRow}>
            {company.logoUrl ? (
              <Image
                unoptimized
                src={company.logoUrl}
                alt={`Logo de ${company.name}`}
                width={56}
                height={56}
                className={s.companyLogo}
              />
            ) : (
              <Avatar name={company.name} size="lg" soft />
            )}
            <div className={s.companyInfo}>
              <p className={s.companyLabel}>Carreiras</p>
              <h1 className={s.heroTitle}>{company.name}</h1>
            </div>
          </div>
          <p className={s.muted}>
            {jobs.length > 0
              ? "Escolha uma vaga abaixo para ver os detalhes e enviar seu currículo."
              : "Não há vagas abertas no momento. Volte em breve para acompanhar novas oportunidades."}
          </p>
        </section>

        {jobs.length > 0 && (
          <div className={s.jobList}>
            {jobs.map((job) => {
              const jobHref = `/vagas/${company.slug}/${job.slug}`;
              const meta: JobMetaItem[] = [
                {
                  icon: "pin",
                  text: formatLocationSummary(job.city, job.state, job.workMode),
                },
                {
                  icon: "briefcase",
                  text: `${CONTRACT_REGIME_LABEL[job.regime]} · ${WORK_SCHEDULE_LABEL[job.schedule]}${job.department ? ` · ${job.department}` : ""}`,
                },
                {
                  icon: "money",
                  text: formatSalarySummary(job.salaryMin, job.salaryMax, job.showSalary),
                },
              ];

              return (
                <JobCard
                  key={job.id}
                  title={job.title}
                  meta={meta}
                  highlight={
                    job.benefits.length > 0 ? (
                      <div className={s.tags}>
                        {job.benefits.slice(0, 3).map((b) => (
                          <Tag key={b}>{b}</Tag>
                        ))}
                        {job.benefits.length > 3 && <Tag>+{job.benefits.length - 3}</Tag>}
                      </div>
                    ) : undefined
                  }
                  actions={
                    <Link
                      href={jobHref}
                      className={buttonClass({ variant: "primary", size: "sm" })}
                    >
                      Ver vaga
                    </Link>
                  }
                />
              );
            })}
          </div>
        )}
      </main>

      <footer className={s.footer}>Página de carreiras publicada com Plugse</footer>
    </div>
  );
}
