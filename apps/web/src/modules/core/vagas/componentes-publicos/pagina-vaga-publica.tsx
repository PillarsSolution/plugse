import { Avatar, Badge, buttonClass, JobMeta, Tag, type JobMetaItem } from "@plugse/ui";
import Image from "next/image";
import Link from "next/link";
import { FormularioCandidatura } from "@/modules/core/candidatura/formulario-candidatura";
import {
  CONTRACT_REGIME_LABEL,
  formatLocationSummary,
  formatSalarySummary,
  WORK_SCHEDULE_LABEL,
} from "../catalogo";
import { buildJobPostingJsonLd, serializeJsonLd } from "../json-ld";
import type { PublicJobView } from "../publica";
import { BlocoCompartilhar } from "./bloco-compartilhar";
import s from "./publica.module.css";

export interface PaginaVagaPublicaProps {
  job: PublicJobView;
  canonicalUrl: string;
  shortUrl: string;
  careerPageHref: string | null;
}

/** Página pública da vaga renderizada no servidor, com JSON-LD JobPosting e compartilhamento. */
export function PaginaVagaPublica({
  job,
  canonicalUrl,
  shortUrl,
  careerPageHref,
}: PaginaVagaPublicaProps) {
  const jsonLd = buildJobPostingJsonLd(job, canonicalUrl);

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
    <div className={s.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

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
          {!job.isConfidential && careerPageHref && (
            <Link href={careerPageHref} className={s.backLink}>
              Ver todas as vagas de {job.company.displayName}
            </Link>
          )}
        </div>
      </header>

      <main className={s.container}>
        <article className={s.card}>
          <div className={s.companyRow}>
            {!job.isConfidential && job.company.logoUrl ? (
              <Image
                unoptimized
                src={job.company.logoUrl}
                alt={`Logo de ${job.company.displayName}`}
                width={56}
                height={56}
                className={s.companyLogo}
              />
            ) : (
              <Avatar
                name={job.isConfidential ? "EC" : job.company.displayName}
                size="lg"
                soft={!job.isConfidential}
              />
            )}
            <div className={s.companyInfo}>
              <p className={s.companyLabel}>{job.company.displayName}</p>
              {job.isConfidential && (
                <div>
                  <Badge tone="navy">Processo confidencial</Badge>
                </div>
              )}
            </div>
          </div>

          <h1 className={s.heroTitle}>{job.title}</h1>
          <JobMeta items={meta} />

          <div className={s.heroActions}>
            <a href="#candidatura" className={`${buttonClass()} ${s.ctaPrimary}`}>
              Candidatar-se a esta vaga
            </a>
          </div>
        </article>

        <section className={s.card} aria-labelledby="sec-descricao">
          <h2 id="sec-descricao" className={s.sectionTitle}>
            Sobre a vaga
          </h2>
          <p className={s.description}>{job.description}</p>
        </section>

        {job.benefits.length > 0 && (
          <section className={s.card} aria-labelledby="sec-beneficios">
            <h2 id="sec-beneficios" className={s.sectionTitle}>
              Benefícios
            </h2>
            <div className={s.tags}>
              {job.benefits.map((benefit) => (
                <Tag key={benefit}>{benefit}</Tag>
              ))}
            </div>
          </section>
        )}

        <section id="candidatura" className={s.applyBox} aria-labelledby="sec-candidatura">
          <h2 id="sec-candidatura" className={s.sectionTitle}>
            Candidatar-se em menos de 1 minuto
          </h2>
          <p className={s.muted}>
            Sem criar conta ou senha: preencha seus dados básicos e envie seu currículo em PDF.
          </p>
          <FormularioCandidatura
            jobId={job.id}
            jobTitle={job.title}
            screeningQuestions={job.screeningQuestions}
            turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
          />
        </section>

        <BlocoCompartilhar
          title={job.title}
          companyDisplayName={job.company.displayName}
          isConfidential={job.isConfidential}
          shortCode={job.shortCode}
          jobSlug={job.slug}
          shortUrl={shortUrl}
        />
      </main>

      <footer className={s.footer}>Página de vagas publicada com Plugse</footer>
    </div>
  );
}
