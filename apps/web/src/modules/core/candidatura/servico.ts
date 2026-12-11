// Serviço de candidatura web sem login (M2, issue #15).
// Assim que a vaga publicada é localizada, todas as leituras e escritas rodam pelo cliente
// Prisma restrito à empresa (`withOrganization`), garantindo isolamento multi-tenant.

import { Prisma, withOrganization, type PrismaClient } from "@plugse/db";
import { sendInngestEvent, type ApplicationCreatedEventData } from "@/lib/inngest";
import {
  createResumeUploadTarget,
  isResumeKeyForJob,
  verifyUploadedResume,
  type ResumeVerificationResult,
  type UploadTarget,
} from "@/lib/r2";
import { parseScreeningQuestions } from "@/modules/core/vagas/catalogo";
import { ApplicationError } from "./erros";
import {
  computeLgpdExpiresAt,
  LGPD_RETENTION_MONTHS,
  validateCandidateFields,
  validateScreeningAnswers,
  validateUploadUrlInput,
  type UploadUrlInput,
} from "./validacao";

type Env = Record<string, string | undefined>;

export interface PrepareResumeUploadOptions {
  env?: Env;
  now?: Date;
}

export async function prepareResumeUpload(
  prisma: PrismaClient,
  rawInput: UploadUrlInput,
  options?: PrepareResumeUploadOptions,
): Promise<{
  uploadUrl: string;
  resumeKey: string;
  headers: Record<string, string>;
  expiresIn: number;
  storage: UploadTarget["storage"];
}> {
  const input = validateUploadUrlInput(rawInput);

  const job = await prisma.job.findUnique({
    where: { id: input.jobId },
    select: { id: true, organizationId: true, status: true },
  });
  if (!job || job.status !== "PUBLISHED") {
    throw new ApplicationError("JOB_NOT_AVAILABLE");
  }

  const target = createResumeUploadTarget(job.organizationId, job.id, {
    env: options?.env,
    now: options?.now,
  });

  return {
    uploadUrl: target.uploadUrl,
    resumeKey: target.objectKey,
    headers: target.headers,
    expiresIn: target.expiresIn,
    storage: target.storage,
  };
}

export interface SubmitApplicationInput {
  jobId: string;
  name: string;
  email: string;
  phone: string;
  resumeKey: string;
  answers?: Record<string, unknown> | null;
  lgpdConsent: boolean;
  honeypot?: string | null;
}

export interface SubmitApplicationDependencies {
  now?: Date;
  env?: Env;
  verifyResume?: (key: string) => Promise<ResumeVerificationResult>;
  publishApplicationCreated?: (
    data: ApplicationCreatedEventData,
    eventId: string,
  ) => Promise<unknown>;
}

export interface SubmitApplicationResult {
  applicationId: string;
  candidateId: string;
  trackingCode: string;
  reusedCandidate: boolean;
}

export async function submitPublicApplication(
  prisma: PrismaClient,
  input: SubmitApplicationInput,
  deps?: SubmitApplicationDependencies,
): Promise<SubmitApplicationResult> {
  const now = deps?.now ?? new Date();
  const candidateData = validateCandidateFields({
    name: input.name,
    email: input.email,
    phone: input.phone,
    lgpdConsent: input.lgpdConsent,
    honeypot: input.honeypot,
  });

  const jobId = input.jobId.trim();
  if (!jobId) throw new ApplicationError("JOB_NOT_AVAILABLE");

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      organizationId: true,
      status: true,
      screeningQuestions: true,
      firstCandidateAt: true,
      pipelineStages: {
        orderBy: { order: "asc" },
        select: { id: true, type: true },
      },
    },
  });
  if (!job || job.status !== "PUBLISHED") {
    throw new ApplicationError("JOB_NOT_AVAILABLE");
  }

  const resumeKey = input.resumeKey.trim();
  if (!isResumeKeyForJob(resumeKey, job.organizationId, job.id)) {
    throw new ApplicationError("INVALID_RESUME");
  }

  const questions = parseScreeningQuestions(job.screeningQuestions);
  const answers = validateScreeningAnswers(questions, input.answers);

  const verifyFn =
    deps?.verifyResume ?? ((key: string) => verifyUploadedResume(key, { env: deps?.env, now }));
  const verification = await verifyFn(resumeKey);
  if (!verification.ok) {
    if (verification.reason === "TOO_LARGE") {
      throw new ApplicationError("INVALID_RESUME", "O currículo em PDF deve ter no máximo 5 MB.");
    }
    if (verification.reason === "NOT_PDF") {
      throw new ApplicationError(
        "INVALID_RESUME",
        "O arquivo enviado não é um PDF válido. Selecione um currículo em PDF.",
      );
    }
    throw new ApplicationError(
      "INVALID_RESUME",
      "Não encontramos o currículo enviado. Selecione o PDF novamente.",
    );
  }

  // Isolamento por empresa a partir da vaga publicada
  const db = withOrganization(prisma, job.organizationId);
  const lgpdExpiresAt = computeLgpdExpiresAt(now);

  const txResult = await db.$transaction(async (tx) => {
    // Reaproveita candidato se já existir na mesma empresa por e-mail OU telefone
    const matches = await tx.candidate.findMany({
      where: {
        OR: [{ email: candidateData.email }, { phone: candidateData.phone }],
      },
      orderBy: { createdAt: "asc" },
    });

    const byEmail = matches.find((c) => c.email === candidateData.email);
    const byPhone = matches.find((c) => c.phone === candidateData.phone);
    const existing = byEmail ?? byPhone ?? null;

    let candidateId: string;
    let reusedCandidate = false;

    if (existing) {
      reusedCandidate = true;
      if (existing.anonymizedAt !== null) {
        const canUpdateEmail = !byEmail || byEmail.id === existing.id;
        const canUpdatePhone = !byPhone || byPhone.id === existing.id;
        const updated = await tx.candidate.update({
          where: { id: existing.id },
          data: {
            name: candidateData.name,
            ...(canUpdateEmail ? { email: candidateData.email } : {}),
            ...(canUpdatePhone ? { phone: candidateData.phone } : {}),
            resumeUrl: resumeKey,
            lgpdConsentAt: now,
            lgpdExpiresAt,
            anonymizedAt: null,
          },
        });
        candidateId = updated.id;
      } else {
        // Candidato ativo: atualiza só consentimento e currículo, sem sobrescrever nome, e-mail ou telefone.
        const updated = await tx.candidate.update({
          where: { id: existing.id },
          data: {
            resumeUrl: resumeKey,
            lgpdConsentAt: now,
            lgpdExpiresAt,
          },
        });
        candidateId = updated.id;
      }
    } else {
      const created = await tx.candidate.create({
        data: {
          organizationId: job.organizationId,
          name: candidateData.name,
          email: candidateData.email,
          phone: candidateData.phone,
          resumeUrl: resumeKey,
          tags: [],
          lgpdConsentAt: now,
          lgpdExpiresAt,
        },
      });
      candidateId = created.id;
    }

    const existingApplication = await tx.application.findFirst({
      where: { jobId: job.id, candidateId },
    });
    if (existingApplication && existingApplication.withdrawnAt === null) {
      throw new ApplicationError("ALREADY_APPLIED");
    }

    let appliedStageId =
      job.pipelineStages.find((s) => s.type === "APPLIED")?.id ?? job.pipelineStages[0]?.id;
    if (!appliedStageId) {
      const fallbackStage = await tx.pipelineStage.create({
        data: {
          organizationId: job.organizationId,
          jobId: job.id,
          name: "Inscritos",
          type: "APPLIED",
          order: 0,
        },
      });
      appliedStageId = fallbackStage.id;
    }

    const answersJson: Prisma.InputJsonValue | typeof Prisma.DbNull =
      answers.length > 0
        ? answers.map((a) => ({
            questionId: a.questionId,
            pergunta: a.pergunta,
            tipo: a.tipo,
            resposta: a.resposta,
          }))
        : Prisma.DbNull;

    const application = existingApplication
      ? await tx.application.update({
          where: { id: existingApplication.id },
          data: {
            stageId: appliedStageId,
            source: "WEB_DIRECT",
            answers: answersJson,
            withdrawnAt: null,
          },
        })
      : await tx.application.create({
          data: {
            organizationId: job.organizationId,
            jobId: job.id,
            candidateId,
            stageId: appliedStageId,
            source: "WEB_DIRECT",
            answers: answersJson,
          },
        });

    if (!job.firstCandidateAt) {
      await tx.job.updateMany({
        where: { id: job.id, firstCandidateAt: null },
        data: { firstCandidateAt: now },
      });
    }

    await tx.lgpdAuditLog.create({
      data: {
        organizationId: job.organizationId,
        performedById: null,
        action: "CONSENT_GIVEN",
        subjectType: "candidate",
        subjectId: candidateId,
        details: {
          jobId: job.id,
          applicationId: application.id,
          source: "WEB_DIRECT",
          retentionMonths: LGPD_RETENTION_MONTHS,
        },
      },
    });

    return {
      applicationId: application.id,
      candidateId,
      trackingCode: application.trackingCode,
      reusedCandidate,
    };
  });

  const eventData: ApplicationCreatedEventData = {
    applicationId: txResult.applicationId,
    jobId: job.id,
    candidateId: txResult.candidateId,
    organizationId: job.organizationId,
    resumeKey,
  };
  const eventId = `application-created-${txResult.applicationId}`;

  const publishFn =
    deps?.publishApplicationCreated ??
    ((data: ApplicationCreatedEventData, id: string) =>
      sendInngestEvent("application.created", data, { id, now, env: deps?.env }));
  try {
    await publishFn(eventData, eventId);
  } catch {
    // A candidatura já está salva: não falha para o candidato nem registra dados pessoais.
    console.error(
      `[candidatura] falha ao publicar application.created (applicationId=${txResult.applicationId})`,
    );
  }

  return txResult;
}
