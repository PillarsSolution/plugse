import { Badge, buttonClass, JobCard, Tag, type BadgeTone, type JobMetaItem } from "@plugse/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import {
  canManageJobs,
  CONTRACT_REGIME_LABEL,
  formatLocationSummary,
  formatSalarySummary,
  isJobStatus,
  JOB_STATUS_LABEL,
  WORK_SCHEDULE_LABEL,
  type JobStatus,
} from "@/modules/core/vagas/catalogo";
import { jobPublicPath, jobQrPath } from "@/modules/core/vagas/link-curto";
import { listOrganizationJobs, resolveActiveJobsLimit } from "@/modules/core/vagas/servico";
import { getOrgContext } from "@/platform/org-context";
import { requireModule } from "@/platform/server";
import { closeJobAction, pauseJobAction, publishJobAction } from "./actions";
import s from "./vagas.module.css";

export const metadata: Metadata = { title: "Vagas | Plugse" };

const STATUS_TONE: Record<JobStatus, BadgeTone> = {
  PUBLISHED: "success",
  DRAFT: "neutral",
  PAUSED: "brand",
  CLOSED: "navy",
};

const FILTERS: ReadonlyArray<{ key: JobStatus | "ALL"; label: string }> = [
  { key: "ALL", label: "Todas" },
  { key: "PUBLISHED", label: "Publicadas" },
  { key: "DRAFT", label: "Rascunhos" },
  { key: "PAUSED", label: "Pausadas" },
  { key: "CLOSED", label: "Encerradas" },
];

export default async function VagasPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { actor, db, organization } = await getOrgContext();
  const entitlements = await requireModule("core");
  const params = await searchParams;
  const activeFilter = isJobStatus(params.status) ? params.status : undefined;

  const { jobs, counts } = await listOrganizationJobs(db, activeFilter);
  const activeLimit = resolveActiveJobsLimit(entitlements);
  const limitReached = activeLimit !== null && counts.PUBLISHED >= activeLimit;
  const canManage = canManageJobs(actor.role);

  return (
    <>
      <div className={s.header}>
        <div className={s.headerInfo}>
          <h1>Vagas</h1>
          <p>Gerencie rascunhos, anúncios publicados e etapas de seleção da empresa.</p>
        </div>
        <div className={s.headerActions}>
          <span className={`${s.quotaNote} ${limitReached ? s.quotaFull : ""}`}>
            {activeLimit === null ? (
              <>
                <strong>{counts.PUBLISHED}</strong>{" "}
                {counts.PUBLISHED === 1 ? "vaga publicada" : "vagas publicadas"} · ilimitadas no
                plano
              </>
            ) : (
              <>
                <strong>
                  {counts.PUBLISHED} de {activeLimit}
                </strong>{" "}
                {activeLimit === 1 ? "vaga publicada" : "vagas publicadas"} no plano
              </>
            )}
          </span>
          <Link
            href={`/vagas/${organization.slug}`}
            target="_blank"
            className={buttonClass({ variant: "secondary" })}
          >
            Página de carreiras
          </Link>
          {canManage && (
            <Link href="/painel/vagas/nova" className={buttonClass()}>
              Nova vaga
            </Link>
          )}
        </div>
      </div>

      {counts.ALL > 0 && (
        <nav className={s.filters} aria-label="Filtrar vagas por status">
          {FILTERS.map((f) => {
            const isCurrent = (f.key === "ALL" && !activeFilter) || f.key === activeFilter;
            const href = f.key === "ALL" ? "/painel/vagas" : `/painel/vagas?status=${f.key}`;
            return (
              <Link
                key={f.key}
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={`${s.filterLink} ${isCurrent ? s.filterActive : ""}`}
              >
                <span>{f.label}</span>
                <span>({counts[f.key]})</span>
              </Link>
            );
          })}
        </nav>
      )}

      {jobs.length === 0 ? (
        <section className={s.empty}>
          <h2>
            {counts.ALL === 0
              ? "Nenhuma vaga cadastrada ainda"
              : "Nenhuma vaga encontrada neste status"}
          </h2>
          <p>
            {counts.ALL === 0
              ? "Crie sua primeira vaga com etapas padrão do Kanban prontas para receber candidatos."
              : "Troque o filtro acima ou cadastre uma nova vaga."}
          </p>
          {canManage && counts.ALL === 0 && (
            <Link href="/painel/vagas/nova" className={buttonClass()}>
              Criar primeira vaga
            </Link>
          )}
        </section>
      ) : (
        <div className={s.list}>
          {jobs.map((job) => {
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
                text: formatSalarySummary(job.salaryMin, job.salaryMax, job.showSalary, {
                  internalView: true,
                }),
              },
              {
                icon: "users",
                text:
                  job._count.applications === 1
                    ? "1 candidatura"
                    : `${job._count.applications} candidaturas`,
              },
              {
                icon: "chart",
                text: job.viewsCount === 1 ? "1 visualização" : `${job.viewsCount} visualizações`,
              },
            ];

            return (
              <JobCard
                key={job.id}
                title={job.title}
                meta={meta}
                status={
                  <div className={s.badges}>
                    {job.isConfidential && <Badge tone="navy">Confidencial</Badge>}
                    <Badge tone={STATUS_TONE[job.status]} dot={job.status === "PUBLISHED"}>
                      {JOB_STATUS_LABEL[job.status]}
                    </Badge>
                  </div>
                }
                highlight={
                  job.benefits.length > 0 ? (
                    <div className={s.benefitTags}>
                      {job.benefits.slice(0, 4).map((b) => (
                        <Tag key={b}>{b}</Tag>
                      ))}
                      {job.benefits.length > 4 && <Tag>+{job.benefits.length - 4}</Tag>}
                    </div>
                  ) : undefined
                }
                actions={
                  canManage ? (
                    <div className={s.cardActions}>
                      {job.status === "PUBLISHED" && (
                        <>
                          <Link
                            href={jobPublicPath(job, organization.slug)}
                            target="_blank"
                            className={buttonClass({ variant: "ghost", size: "sm" })}
                          >
                            Ver anúncio
                          </Link>
                          <a
                            href={jobQrPath(job.shortCode, { download: true })}
                            download={
                              job.isConfidential
                                ? `qr-vaga-${job.shortCode}.png`
                                : `qr-vaga-${job.slug}.png`
                            }
                            className={buttonClass({ variant: "ghost", size: "sm" })}
                          >
                            QR Code (PNG)
                          </a>
                        </>
                      )}
                      {job.status !== "CLOSED" && (
                        <Link
                          href={`/painel/vagas/${job.id}/editar`}
                          className={buttonClass({ variant: "secondary", size: "sm" })}
                        >
                          Editar
                        </Link>
                      )}
                      {(job.status === "DRAFT" || job.status === "PAUSED") && (
                        <ActionForm
                          action={publishJobAction}
                          submitLabel={job.status === "PAUSED" ? "Republicar" : "Publicar"}
                          variant="primary"
                          layout="compact"
                        >
                          <input type="hidden" name="jobId" value={job.id} />
                        </ActionForm>
                      )}
                      {job.status === "PUBLISHED" && (
                        <ActionForm
                          action={pauseJobAction}
                          submitLabel="Pausar"
                          variant="secondary"
                          layout="compact"
                        >
                          <input type="hidden" name="jobId" value={job.id} />
                        </ActionForm>
                      )}
                      {job.status !== "CLOSED" && (
                        <ActionForm
                          action={closeJobAction}
                          submitLabel="Encerrar"
                          variant="ghost"
                          layout="compact"
                        >
                          <input type="hidden" name="jobId" value={job.id} />
                        </ActionForm>
                      )}
                    </div>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </>
  );
}
