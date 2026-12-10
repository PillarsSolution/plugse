import { Badge, type BadgeTone } from "@plugse/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { appUrl } from "@/lib/app-url";
import {
  canManageJobs,
  CONFIDENTIAL_COMPANY_LABEL,
  JOB_STATUS_LABEL,
  parseScreeningQuestions,
  type JobStatus,
} from "@/modules/core/vagas/catalogo";
import { BlocoCompartilhar } from "@/modules/core/vagas/componentes-publicos/bloco-compartilhar";
import { activeJobsLimitMessage } from "@/modules/core/vagas/erros";
import { jobPublicPath, jobShortPath } from "@/modules/core/vagas/link-curto";
import {
  getOrganizationJob,
  listOrganizationJobs,
  resolveActiveJobsLimit,
} from "@/modules/core/vagas/servico";
import { getOrgContext } from "@/platform/org-context";
import { requireModule } from "@/platform/server";
import { closeJobAction, pauseJobAction, publishJobAction, updateJobAction } from "../../actions";
import { JobForm } from "../../job-form";
import s from "../../vagas.module.css";

export const metadata: Metadata = { title: "Editar vaga | Plugse" };

const STATUS_TONE: Record<JobStatus, BadgeTone> = {
  PUBLISHED: "success",
  DRAFT: "neutral",
  PAUSED: "brand",
  CLOSED: "navy",
};

export default async function EditarVagaPage({ params }: { params: Promise<{ id: string }> }) {
  const { actor, db, organization } = await getOrgContext();
  if (!canManageJobs(actor.role)) redirect("/painel/vagas");

  const entitlements = await requireModule("core");
  const { id } = await params;

  const [job, { counts }] = await Promise.all([
    getOrganizationJob(db, id),
    listOrganizationJobs(db),
  ]);
  if (!job) notFound();

  const activeLimit = resolveActiveJobsLimit(entitlements);
  const activeExcludingSelf =
    job.status === "PUBLISHED" ? Math.max(0, counts.PUBLISHED - 1) : counts.PUBLISHED;
  const canPublish = activeLimit === null || activeExcludingSelf < activeLimit;

  return (
    <>
      <p className={s.breadcrumb}>
        <Link href="/painel/vagas">Vagas</Link> / {job.title}
      </p>
      <div className={s.header}>
        <div className={s.headerInfo}>
          <h1>Editar vaga</h1>
          <p>Atualize os dados da vaga ou altere seu status de publicação.</p>
        </div>
      </div>

      <section className={s.statusPanel} aria-label="Status da vaga">
        <div className={s.badges}>
          <Badge tone={STATUS_TONE[job.status]} dot={job.status === "PUBLISHED"}>
            {JOB_STATUS_LABEL[job.status]}
          </Badge>
          {job.isConfidential && <Badge tone="navy">Confidencial</Badge>}
          <Badge>
            {job.viewsCount === 1 ? "1 visualização" : `${job.viewsCount} visualizações`}
          </Badge>
        </div>
        <div className={s.cardActions}>
          {(job.status === "DRAFT" || job.status === "PAUSED") && (
            <ActionForm
              action={publishJobAction}
              submitLabel={job.status === "PAUSED" ? "Republicar vaga" : "Publicar vaga"}
              variant="primary"
              layout="compact"
            >
              <input type="hidden" name="jobId" value={job.id} />
            </ActionForm>
          )}
          {job.status === "PUBLISHED" && (
            <ActionForm
              action={pauseJobAction}
              submitLabel="Pausar vaga"
              variant="secondary"
              layout="compact"
            >
              <input type="hidden" name="jobId" value={job.id} />
            </ActionForm>
          )}
          {job.status !== "CLOSED" && (
            <ActionForm
              action={closeJobAction}
              submitLabel="Encerrar vaga"
              variant="ghost"
              layout="compact"
            >
              <input type="hidden" name="jobId" value={job.id} />
            </ActionForm>
          )}
        </div>
      </section>

      {job.status === "PUBLISHED" && (
        <BlocoCompartilhar
          heading="Divulgação da vaga"
          title={job.title}
          companyDisplayName={job.isConfidential ? CONFIDENTIAL_COMPANY_LABEL : organization.name}
          isConfidential={job.isConfidential}
          shortCode={job.shortCode}
          jobSlug={job.slug}
          shortUrl={appUrl(jobShortPath(job.shortCode))}
          publicUrl={jobPublicPath(job, organization.slug)}
        />
      )}

      <JobForm
        mode="edit"
        action={updateJobAction}
        canPublish={canPublish}
        publishBlockedReason={
          !canPublish && activeLimit !== null ? activeJobsLimitMessage(activeLimit) : null
        }
        initialValues={{
          id: job.id,
          title: job.title,
          description: job.description,
          department: job.department ?? "",
          city: job.city ?? "",
          state: job.state ?? "",
          workMode: job.workMode,
          regime: job.regime,
          schedule: job.schedule,
          salaryMin: job.salaryMin !== null ? String(job.salaryMin) : "",
          salaryMax: job.salaryMax !== null ? String(job.salaryMax) : "",
          showSalary: job.showSalary,
          benefits: job.benefits,
          isConfidential: job.isConfidential,
          screeningQuestions: parseScreeningQuestions(job.screeningQuestions),
          status: job.status,
        }}
      />
    </>
  );
}
