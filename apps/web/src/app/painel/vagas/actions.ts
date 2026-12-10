"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field, type FormState } from "@/lib/form-state";
import { JobError } from "@/modules/core/vagas/erros";
import { jobInputFromFormData } from "@/modules/core/vagas/formulario";
import { closeJob, createJob, pauseJob, publishJob, updateJob } from "@/modules/core/vagas/servico";
import { getOrgContext } from "@/platform/org-context";
import { requireModule } from "@/platform/server";

// A empresa e o papel vêm sempre da sessão (getOrgContext), nunca do formulário ou da URL.

function revalidateJobs(jobId?: string) {
  revalidatePath("/painel/vagas");
  if (jobId) revalidatePath(`/painel/vagas/${jobId}/editar`);
}

export async function createJobAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor, db } = await getOrgContext();
  const entitlements = await requireModule("core");
  const publish = field(formData, "intent") === "publish";

  try {
    await createJob(db, actor, jobInputFromFormData(formData), {
      publish,
      entitlements,
    });
  } catch (error) {
    if (error instanceof JobError) return { error: error.message };
    throw error;
  }

  revalidateJobs();
  redirect("/painel/vagas");
}

export async function updateJobAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor, db } = await getOrgContext();
  const entitlements = await requireModule("core");
  const jobId = field(formData, "jobId");
  const publish = field(formData, "intent") === "publish";

  try {
    await updateJob(db, actor, jobId, jobInputFromFormData(formData));
    if (publish) {
      await publishJob(db, actor, jobId, entitlements);
    }
  } catch (error) {
    if (error instanceof JobError) return { error: error.message };
    throw error;
  }

  revalidateJobs(jobId);
  return { ok: publish ? "Vaga salva e publicada." : "Alterações salvas." };
}

export async function publishJobAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor, db } = await getOrgContext();
  const entitlements = await requireModule("core");
  const jobId = field(formData, "jobId");

  try {
    await publishJob(db, actor, jobId, entitlements);
  } catch (error) {
    if (error instanceof JobError) return { error: error.message };
    throw error;
  }

  revalidateJobs(jobId);
  return { ok: "Vaga publicada." };
}

export async function pauseJobAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor, db } = await getOrgContext();
  await requireModule("core");
  const jobId = field(formData, "jobId");

  try {
    await pauseJob(db, actor, jobId);
  } catch (error) {
    if (error instanceof JobError) return { error: error.message };
    throw error;
  }

  revalidateJobs(jobId);
  return { ok: "Vaga pausada." };
}

export async function closeJobAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor, db } = await getOrgContext();
  await requireModule("core");
  const jobId = field(formData, "jobId");

  try {
    await closeJob(db, actor, jobId);
  } catch (error) {
    if (error instanceof JobError) return { error: error.message };
    throw error;
  }

  revalidateJobs(jobId);
  return { ok: "Vaga encerrada." };
}
