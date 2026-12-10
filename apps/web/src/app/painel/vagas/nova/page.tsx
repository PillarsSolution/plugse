import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canManageJobs } from "@/modules/core/vagas/catalogo";
import { activeJobsLimitMessage } from "@/modules/core/vagas/erros";
import { listOrganizationJobs, resolveActiveJobsLimit } from "@/modules/core/vagas/servico";
import { getOrgContext } from "@/platform/org-context";
import { requireModule } from "@/platform/server";
import { createJobAction } from "../actions";
import { JobForm } from "../job-form";
import s from "../vagas.module.css";

export const metadata: Metadata = { title: "Nova vaga | Plugse" };

export default async function NovaVagaPage() {
  const { actor, db } = await getOrgContext();
  if (!canManageJobs(actor.role)) redirect("/painel/vagas");

  const entitlements = await requireModule("core");
  const { counts } = await listOrganizationJobs(db);
  const activeLimit = resolveActiveJobsLimit(entitlements);
  const canPublish = activeLimit === null || counts.PUBLISHED < activeLimit;

  return (
    <>
      <p className={s.breadcrumb}>
        <Link href="/painel/vagas">Vagas</Link> / Nova vaga
      </p>
      <div className={s.headerInfo}>
        <h1>Nova vaga</h1>
        <p>Ao salvar, as 6 etapas padrão do Kanban são criadas automaticamente para esta vaga.</p>
      </div>
      <JobForm
        mode="create"
        action={createJobAction}
        canPublish={canPublish}
        publishBlockedReason={
          !canPublish && activeLimit !== null ? activeJobsLimitMessage(activeLimit) : null
        }
      />
    </>
  );
}
