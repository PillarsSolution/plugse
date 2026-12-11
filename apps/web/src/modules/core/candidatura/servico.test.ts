// @vitest-environment node
import { createPrismaClient, type PrismaClient } from "@plugse/db";
import { seedPlanCatalog } from "@plugse/platform/catalog";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PUT as putLocalUpload } from "@/app/api/candidaturas/upload-local/route";
import type { ApplicationCreatedEventData } from "@/lib/inngest";
import type { Actor } from "@/modules/core/equipe/servico";
import { createJob } from "@/modules/core/vagas/servico";
import { withOrganization } from "@plugse/db";
import { getEntitlements } from "@plugse/platform";
import { registry } from "@/modules";
import { prepareResumeUpload, submitPublicApplication } from "./servico";

const hasDb = Boolean(process.env.DATABASE_URL);
const SLUG_PREFIX = "teste-candidatura";
const EMAIL_DOMAIN = "@teste-candidatura.plugse.dev";
const NOW = new Date("2026-12-10T18:00:00Z");

describe.skipIf(!hasDb)("candidatura web sem login (banco)", () => {
  const prisma: PrismaClient = hasDb ? createPrismaClient() : (undefined as never);
  let orgId: string;
  let job1Id: string;
  let job2Id: string;
  let job3Id: string;
  let draftJobId: string;

  const cleanup = async () => {
    await prisma.organization.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } });
  };

  async function uploadValidPdf(jobId: string): Promise<string> {
    const prep = await prepareResumeUpload(prisma, {
      jobId,
      fileName: "curriculo.pdf",
      contentType: "application/pdf",
      sizeBytes: 1024,
    });

    const pdfContent = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF");
    const putReq = new NextRequest(prep.uploadUrl, {
      method: "PUT",
      headers: prep.headers,
      body: pdfContent,
    });
    const putRes = await putLocalUpload(putReq);
    expect(putRes.status).toBe(200);
    return prep.resumeKey;
  }

  beforeAll(async () => {
    await seedPlanCatalog(prisma);
  });

  beforeEach(async () => {
    await cleanup();
    const user = await prisma.user.create({
      data: { email: `dono${EMAIL_DOMAIN}`, name: "Dono Candidatura" },
    });
    const org = await prisma.organization.create({
      data: {
        name: "Supermercado Central",
        slug: `${SLUG_PREFIX}-org-a`,
        plan: "ESSENCIAL",
        memberships: { create: { userId: user.id, role: "OWNER" } },
      },
    });
    orgId = org.id;

    const db = withOrganization(prisma, org.id);
    const actor: Actor = { userId: user.id, organizationId: org.id, role: "OWNER" };
    const ent = await getEntitlements({ prisma, registry, organizationId: org.id, now: NOW });

    const j1 = await createJob(
      db,
      actor,
      {
        title: "Operador de Caixa",
        description: "Operação de caixa e atendimento direto aos clientes.",
        screeningQuestions: [
          { id: "q-sabado", pergunta: "Disponibilidade aos sábados?", tipo: "sim_nao" },
        ],
      },
      { publish: true, entitlements: ent, now: NOW },
    );
    const j2 = await createJob(
      db,
      actor,
      {
        title: "Repositor de Mercearia",
        description: "Reposição de produtos, validade e organização de estoque.",
      },
      { publish: true, entitlements: ent, now: NOW },
    );
    const j3 = await createJob(
      db,
      actor,
      {
        title: "Fiscal de Loja",
        description: "Apoio na entrada da loja, prevenção de perdas e orientação.",
      },
      { publish: true, entitlements: ent, now: NOW },
    );
    const draft = await createJob(db, actor, {
      title: "Vaga em Rascunho",
      description: "Rascunho não aceita candidatura pública.",
    });

    job1Id = j1.id;
    job2Id = j2.id;
    job3Id = j3.id;
    draftJobId = draft.id;
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("grava candidatura na etapa Inscritos, normaliza E.164, registra LGPD e dispara application.created", async () => {
    const events: Array<{ id: string; data: ApplicationCreatedEventData }> = [];
    const resumeKey = await uploadValidPdf(job1Id);

    const result = await submitPublicApplication(
      prisma,
      {
        jobId: job1Id,
        name: "  Maria Eduarda Santos  ",
        email: `MARIA${EMAIL_DOMAIN}`,
        phone: "(11) 98765-4321",
        resumeKey,
        answers: { "q-sabado": "sim" },
        lgpdConsent: true,
      },
      {
        now: NOW,
        publishApplicationCreated: async (data, id) => {
          events.push({ id, data });
        },
      },
    );

    expect(result.reusedCandidate).toBe(false);
    expect(result.trackingCode.length).toBeGreaterThanOrEqual(16);

    const candidate = await prisma.candidate.findUniqueOrThrow({
      where: { id: result.candidateId },
    });
    expect(candidate.name).toBe("Maria Eduarda Santos");
    expect(candidate.email).toBe(`maria${EMAIL_DOMAIN}`);
    expect(candidate.phone).toBe("+5511987654321");
    expect(candidate.resumeUrl).toBe(resumeKey);
    expect(candidate.lgpdConsentAt).toEqual(NOW);
    expect(candidate.lgpdExpiresAt.toISOString().slice(0, 10)).toBe("2028-12-10");

    const application = await prisma.application.findUniqueOrThrow({
      where: { id: result.applicationId },
      include: { stage: true },
    });
    expect(application.stage.type).toBe("APPLIED");
    expect(application.source).toBe("WEB_DIRECT");

    const updatedJob = await prisma.job.findUniqueOrThrow({ where: { id: job1Id } });
    expect(updatedJob.firstCandidateAt).toEqual(NOW);

    const auditLogs = await prisma.lgpdAuditLog.findMany({
      where: { organizationId: orgId, subjectId: candidate.id },
    });
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0]?.action).toBe("CONSENT_GIVEN");
    expect(JSON.stringify(auditLogs[0]?.details)).not.toContain("Maria");

    expect(events).toEqual([
      {
        id: `application-created-${result.applicationId}`,
        data: {
          applicationId: result.applicationId,
          jobId: job1Id,
          candidateId: result.candidateId,
          organizationId: orgId,
          resumeKey,
        },
      },
    ]);
  });

  it("reaproveita candidato existente na empresa pelo mesmo e-mail ou pelo mesmo telefone e isola outra empresa", async () => {
    const nopPublish = async () => {};

    const key1 = await uploadValidPdf(job1Id);
    const first = await submitPublicApplication(
      prisma,
      {
        jobId: job1Id,
        name: "Carlos Lima",
        email: `carlos${EMAIL_DOMAIN}`,
        phone: "(31) 99123-4567",
        resumeKey: key1,
        answers: { "q-sabado": "nao" },
        lgpdConsent: true,
      },
      { now: NOW, publishApplicationCreated: nopPublish },
    );

    // Mesma vaga bloqueia duplicidade
    const keyDup = await uploadValidPdf(job1Id);
    await expect(
      submitPublicApplication(
        prisma,
        {
          jobId: job1Id,
          name: "Carlos Lima",
          email: `carlos${EMAIL_DOMAIN}`,
          phone: "(31) 99123-4567",
          resumeKey: keyDup,
          answers: { "q-sabado": "sim" },
          lgpdConsent: true,
        },
        { now: NOW, publishApplicationCreated: nopPublish },
      ),
    ).rejects.toMatchObject({ code: "ALREADY_APPLIED" });

    // Vaga 2 com MESMO E-MAIL (tentando outro nome e outro telefone): reaproveita sem sobrescrever dados pessoais
    const later = new Date("2026-12-15T10:00:00Z");
    const key2 = await uploadValidPdf(job2Id);
    const byEmail = await submitPublicApplication(
      prisma,
      {
        jobId: job2Id,
        name: "Tentativa Sobrescrever Nome",
        email: `carlos${EMAIL_DOMAIN}`,
        phone: "(31) 99888-7766",
        resumeKey: key2,
        lgpdConsent: true,
      },
      { now: later, publishApplicationCreated: nopPublish },
    );
    expect(byEmail.reusedCandidate).toBe(true);
    expect(byEmail.candidateId).toBe(first.candidateId);

    const afterEmailReuse = await prisma.candidate.findUniqueOrThrow({
      where: { id: first.candidateId },
    });
    expect(afterEmailReuse.name).toBe("Carlos Lima");
    expect(afterEmailReuse.email).toBe(`carlos${EMAIL_DOMAIN}`);
    expect(afterEmailReuse.phone).toBe("+5531991234567");
    expect(afterEmailReuse.resumeUrl).toBe(key2);
    expect(afterEmailReuse.lgpdConsentAt).toEqual(later);

    // Vaga 3 com MESMO TELEFONE original (e outro nome/e-mail): reaproveita sem sobrescrever nome ou e-mail
    const later2 = new Date("2026-12-16T10:00:00Z");
    const key3 = await uploadValidPdf(job3Id);
    const byPhone = await submitPublicApplication(
      prisma,
      {
        jobId: job3Id,
        name: "Outra Pessoa Mesmo Telefone",
        email: `carlos.novo${EMAIL_DOMAIN}`,
        phone: "31991234567",
        resumeKey: key3,
        lgpdConsent: true,
      },
      { now: later2, publishApplicationCreated: nopPublish },
    );
    expect(byPhone.reusedCandidate).toBe(true);
    expect(byPhone.candidateId).toBe(first.candidateId);
    expect(await prisma.candidate.count({ where: { organizationId: orgId } })).toBe(1);

    const afterPhoneReuse = await prisma.candidate.findUniqueOrThrow({
      where: { id: first.candidateId },
    });
    expect(afterPhoneReuse.name).toBe("Carlos Lima");
    expect(afterPhoneReuse.email).toBe(`carlos${EMAIL_DOMAIN}`);
    expect(afterPhoneReuse.phone).toBe("+5531991234567");
    expect(afterPhoneReuse.resumeUrl).toBe(key3);
    expect(afterPhoneReuse.lgpdConsentAt).toEqual(later2);

    // Outra empresa cria registro separado (isolamento multi-tenant)
    const orgB = await prisma.organization.create({
      data: { name: "Outra Loja", slug: `${SLUG_PREFIX}-org-b`, plan: "ESSENCIAL" },
    });
    const dbB = withOrganization(prisma, orgB.id);
    const entB = await getEntitlements({ prisma, registry, organizationId: orgB.id, now: NOW });
    const jobB = await createJob(
      dbB,
      { userId: "u", organizationId: orgB.id, role: "OWNER" },
      { title: "Vendedor", description: "Vendas em outra empresa isolada." },
      { publish: true, entitlements: entB, now: NOW },
    );
    const keyB = await uploadValidPdf(jobB.id);
    const appB = await submitPublicApplication(
      prisma,
      {
        jobId: jobB.id,
        name: "Carlos Eduardo Lima",
        email: `carlos.novo${EMAIL_DOMAIN}`,
        phone: "(31) 99888-7766",
        resumeKey: keyB,
        lgpdConsent: true,
      },
      { now: later, publishApplicationCreated: nopPublish },
    );
    expect(appB.reusedCandidate).toBe(false);
    expect(appB.candidateId).not.toBe(first.candidateId);
  });

  it("regrava nome, e-mail e telefone quando o candidato existente estava anonimizado", async () => {
    const anonymized = await prisma.candidate.create({
      data: {
        organizationId: orgId,
        name: "Anonimizado",
        email: `anon${EMAIL_DOMAIN}`,
        phone: "+5521998765432",
        tags: [],
        lgpdConsentAt: new Date("2025-01-01T00:00:00Z"),
        lgpdExpiresAt: new Date("2026-01-01T00:00:00Z"),
        anonymizedAt: new Date("2026-06-01T00:00:00Z"),
      },
    });

    const resumeKey = await uploadValidPdf(job2Id);
    const result = await submitPublicApplication(
      prisma,
      {
        jobId: job2Id,
        name: "Fernanda Rocha",
        email: `fernanda${EMAIL_DOMAIN}`,
        phone: "(21) 99876-5432",
        resumeKey,
        lgpdConsent: true,
      },
      { now: NOW, publishApplicationCreated: async () => {} },
    );

    expect(result.reusedCandidate).toBe(true);
    expect(result.candidateId).toBe(anonymized.id);

    const restored = await prisma.candidate.findUniqueOrThrow({ where: { id: anonymized.id } });
    expect(restored.anonymizedAt).toBeNull();
    expect(restored.name).toBe("Fernanda Rocha");
    expect(restored.email).toBe(`fernanda${EMAIL_DOMAIN}`);
    expect(restored.phone).toBe("+5521998765432");
    expect(restored.resumeUrl).toBe(resumeKey);
    expect(restored.lgpdConsentAt).toEqual(NOW);
  });

  it("conclui a candidatura mesmo se o Inngest falhar, registrando só o applicationId sem dados pessoais", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const resumeKey = await uploadValidPdf(job2Id);
      const result = await submitPublicApplication(
        prisma,
        {
          jobId: job2Id,
          name: "Paula Mendes",
          email: `paula${EMAIL_DOMAIN}`,
          phone: "(11) 99777-6655",
          resumeKey,
          lgpdConsent: true,
        },
        {
          now: NOW,
          publishApplicationCreated: async () => {
            throw new Error("Inngest indisponível");
          },
        },
      );

      const savedApp = await prisma.application.findUnique({
        where: { id: result.applicationId },
      });
      expect(savedApp).not.toBeNull();
      expect(errorSpy).toHaveBeenCalledTimes(1);

      const loggedMessage = String(errorSpy.mock.calls[0]?.[0] ?? "");
      expect(loggedMessage).toContain(result.applicationId);
      expect(loggedMessage).not.toContain("Paula");
      expect(loggedMessage).not.toContain(`paula${EMAIL_DOMAIN}`);
      expect(loggedMessage).not.toContain("99777");
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("rejeita vaga não publicada e chave de currículo de outra vaga", async () => {
    await expect(
      prepareResumeUpload(prisma, {
        jobId: draftJobId,
        fileName: "cv.pdf",
        contentType: "application/pdf",
        sizeBytes: 1024,
      }),
    ).rejects.toMatchObject({ code: "JOB_NOT_AVAILABLE" });

    const keyJob1 = await uploadValidPdf(job1Id);
    await expect(
      submitPublicApplication(prisma, {
        jobId: job2Id,
        name: "Joana",
        email: `joana${EMAIL_DOMAIN}`,
        phone: "11991112222",
        resumeKey: keyJob1, // chave emitida para job1 usada em job2
        lgpdConsent: true,
      }),
    ).rejects.toMatchObject({ code: "INVALID_RESUME" });
  });
});
