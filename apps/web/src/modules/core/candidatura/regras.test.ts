import { describe, expect, it, vi } from "vitest";
import {
  extractClientIp,
  SlidingWindowRateLimiter,
  TURNSTILE_APPLY_ACTION,
  verifyTurnstileCaptcha,
} from "@/lib/antispam";
import { sendInngestEvent } from "@/lib/inngest";
import {
  buildResumeKey,
  hasPdfMagicBytes,
  isResumeKeyForJob,
  MAX_RESUME_BYTES,
  presignR2PutUrl,
  verifyUploadedResume,
} from "@/lib/r2";
import { normalizePhoneToE164 } from "./telefone";
import {
  computeLgpdExpiresAt,
  validateCandidateFields,
  validateScreeningAnswers,
  validateUploadUrlInput,
} from "./validacao";

describe("normalização de telefone para E.164", () => {
  it("normaliza celulares e fixos brasileiros com ou sem máscara/+55 e rejeita inválidos", () => {
    expect(normalizePhoneToE164("(11) 99876-5432")).toBe("+5511998765432");
    expect(normalizePhoneToE164("011 99876-5432")).toBe("+5511998765432");
    expect(normalizePhoneToE164("5511998765432")).toBe("+5511998765432");
    expect(normalizePhoneToE164("+55 (31) 3222-4455")).toBe("+553132224455");
    expect(normalizePhoneToE164("+351 912 345 678")).toBe("+351912345678");

    expect(normalizePhoneToE164("12345")).toBeNull();
    expect(normalizePhoneToE164("(01) 99999-9999")).toBeNull();
    expect(normalizePhoneToE164("(11) 00000-0000")).toBeNull();
  });
});

describe("validação de PDF até 5 MB e upload direto ao Cloudflare R2", () => {
  const r2Env = {
    APP_ENV: "producao",
    R2_ACCOUNT_ID: "acc123",
    R2_ACCESS_KEY_ID: "AKIA_TEST",
    R2_SECRET_ACCESS_KEY: "secret_test_key_12345",
    R2_BUCKET_NAME: "plugse-curriculos",
  };

  it("aceita apenas PDF de até 5 MB e gera URL pré-assinada SigV4 direta para o R2 sem PII", () => {
    expect(
      validateUploadUrlInput({
        jobId: "job-1",
        fileName: "Curriculo-Maria.PDF",
        contentType: "application/pdf",
        sizeBytes: MAX_RESUME_BYTES,
      }),
    ).toMatchObject({ contentType: "application/pdf", sizeBytes: MAX_RESUME_BYTES });

    expect(() =>
      validateUploadUrlInput({
        jobId: "job-1",
        fileName: "curriculo.docx",
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        sizeBytes: 120_000,
      }),
    ).toThrow(/PDF/i);

    expect(() =>
      validateUploadUrlInput({
        jobId: "job-1",
        fileName: "curriculo.pdf",
        contentType: "application/pdf",
        sizeBytes: MAX_RESUME_BYTES + 1,
      }),
    ).toThrow(/5 MB/i);

    const key = buildResumeKey("org-1", "job-1", "file-uuid-1");
    expect(key).toBe("curriculos/org-1/job-1/file-uuid-1.pdf");
    expect(isResumeKeyForJob(key, "org-1", "job-1")).toBe(true);
    expect(isResumeKeyForJob(key, "org-2", "job-1")).toBe(false);

    const signed = presignR2PutUrl(
      {
        accountId: r2Env.R2_ACCOUNT_ID,
        accessKeyId: r2Env.R2_ACCESS_KEY_ID,
        secretAccessKey: r2Env.R2_SECRET_ACCESS_KEY,
        bucketName: r2Env.R2_BUCKET_NAME,
      },
      key,
      { now: new Date("2026-12-10T18:00:00Z") },
    );

    expect(signed.uploadUrl).toContain(
      "https://acc123.r2.cloudflarestorage.com/plugse-curriculos/curriculos/org-1/job-1/file-uuid-1.pdf",
    );
    expect(signed.uploadUrl).toContain("X-Amz-Algorithm=AWS4-HMAC-SHA256");
    expect(signed.uploadUrl).toContain("X-Amz-SignedHeaders=content-type%3Bhost");
    expect(signed.uploadUrl).toMatch(/X-Amz-Signature=[0-9a-f]{64}$/);
  });

  it("verifica assinatura binária %PDF- e tamanho no R2 e apaga objetos inválidos", async () => {
    const pdfBytes = new TextEncoder().encode("%PDF-1.7 conteudo");
    expect(hasPdfMagicBytes(pdfBytes)).toBe(true);
    expect(hasPdfMagicBytes(new TextEncoder().encode("MZ-exe"))).toBe(false);

    const fetchOk = vi.fn<typeof fetch>(async () => {
      return new Response(pdfBytes.subarray(0, 5), {
        status: 206,
        headers: { "Content-Range": "bytes 0-4/245000" },
      });
    });

    const okResult = await verifyUploadedResume("curriculos/org-1/job-1/a.pdf", {
      env: r2Env,
      fetchImpl: fetchOk,
    });
    expect(okResult).toEqual({ ok: true, sizeBytes: 245000 });

    const calls: string[] = [];
    const fetchFakeFile = vi.fn<typeof fetch>(async (_input, init) => {
      calls.push(init?.method ?? "GET");
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return new Response(new TextEncoder().encode("<html>"), {
        status: 206,
        headers: { "Content-Range": "bytes 0-4/1024" },
      });
    });

    const badResult = await verifyUploadedResume("curriculos/org-1/job-1/fake.pdf", {
      env: r2Env,
      fetchImpl: fetchFakeFile,
    });
    expect(badResult).toEqual({ ok: false, reason: "NOT_PDF" });
    expect(calls).toEqual(["GET", "DELETE"]);
  });
});

describe("evento application.created no Inngest", () => {
  it("publica o envelope application.created na API do Inngest sem dados pessoais", async () => {
    let sentUrl = "";
    let sentBody = "";
    const fakeFetch = vi.fn<typeof fetch>(async (input, init) => {
      sentUrl = String(input);
      sentBody = String(init?.body ?? "");
      return new Response(JSON.stringify({ status: 200 }), { status: 200 });
    });

    const now = new Date("2026-12-10T18:30:00Z");
    const outcome = await sendInngestEvent(
      "application.created",
      {
        applicationId: "app-1",
        jobId: "job-1",
        candidateId: "cand-1",
        organizationId: "org-1",
        resumeKey: "curriculos/org-1/job-1/f1.pdf",
      },
      {
        id: "application-created-app-1",
        now,
        env: {
          APP_ENV: "producao",
          INNGEST_EVENT_KEY: "evt_key_abc",
          INNGEST_EVENT_API_URL: "https://inn.gs",
        },
        fetchImpl: fakeFetch,
      },
    );

    expect(outcome).toEqual({ mode: "sent" });
    expect(sentUrl).toBe("https://inn.gs/e/evt_key_abc");
    const parsed = JSON.parse(sentBody) as Array<Record<string, unknown>>;
    expect(parsed).toEqual([
      {
        id: "application-created-app-1",
        name: "application.created",
        data: {
          applicationId: "app-1",
          jobId: "job-1",
          candidateId: "cand-1",
          organizationId: "org-1",
          resumeKey: "curriculos/org-1/job-1/f1.pdf",
        },
        ts: now.getTime(),
      },
    ]);
  });
});

describe("proteção anti-spam: rate limit, honeypot, Turnstile e consentimento LGPD", () => {
  it("aplica rate limit por janela deslizante e libera após expirar", () => {
    const limiter = new SlidingWindowRateLimiter();
    const ip = extractClientIp(new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" }));
    expect(ip).toBe("203.0.113.10");

    expect(limiter.check("submit", ip, 2, 60_000, 1_000).allowed).toBe(true);
    expect(limiter.check("submit", ip, 2, 60_000, 2_000).allowed).toBe(true);
    const blocked = limiter.check("submit", ip, 2, 60_000, 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(58);

    // Outro IP não é afetado
    expect(limiter.check("submit", "198.51.100.7", 2, 60_000, 3_000).allowed).toBe(true);
    // Após a janela de 60s, volta a permitir
    expect(limiter.check("submit", ip, 2, 60_000, 62_000).allowed).toBe(true);
  });

  it("valida Cloudflare Turnstile (success, action e hostname) e falha fechado em produção", async () => {
    // Em produção sem segredo falha fechado
    const missingProd = await verifyTurnstileCaptcha({
      token: "tok",
      env: { APP_ENV: "producao", BETTER_AUTH_URL: "https://app.plugse.com.br" },
    });
    expect(missingProd.ok).toBe(false);

    // Com segredo valida siteverify + action + hostname
    const validVerify = await verifyTurnstileCaptcha({
      token: "cf_token_valido",
      remoteIp: "203.0.113.10",
      expectedAction: TURNSTILE_APPLY_ACTION,
      env: {
        APP_ENV: "producao",
        BETTER_AUTH_URL: "https://app.plugse.com.br",
        TURNSTILE_SECRET_KEY: "sec_123",
      },
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            success: true,
            action: "job_apply",
            hostname: "app.plugse.com.br",
          }),
          { status: 200 },
        ),
    });
    expect(validVerify).toEqual({ ok: true, mode: "verified" });

    // Hostname localhost em produção é rejeitado mesmo se retornado pelo provedor
    const spoofHost = await verifyTurnstileCaptcha({
      token: "cf_token_spoof",
      env: {
        APP_ENV: "producao",
        BETTER_AUTH_URL: "https://app.plugse.com.br",
        TURNSTILE_SECRET_KEY: "sec_123",
        TURNSTILE_HOSTNAMES: "app.plugse.com.br,localhost",
      },
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            success: true,
            action: "job_apply",
            hostname: "localhost",
          }),
          { status: 200 },
        ),
    });
    expect(spoofHost.ok).toBe(false);
  });

  it("exige consentimento LGPD explícito, bloqueia honeypot e valida perguntas rápidas", () => {
    expect(() =>
      validateCandidateFields({
        name: "Bot",
        email: "bot@exemplo.com",
        phone: "11999998888",
        lgpdConsent: true,
        honeypot: "https://spam.invalid",
      }),
    ).toThrow();

    expect(() =>
      validateCandidateFields({
        name: "Ana Silva",
        email: "ana@exemplo.com",
        phone: "11999998888",
        lgpdConsent: false,
      }),
    ).toThrow(/LGPD/i);

    expect(computeLgpdExpiresAt(new Date("2026-12-10T12:00:00Z")).toISOString().slice(0, 10)).toBe(
      "2028-12-10",
    );

    const answers = validateScreeningAnswers(
      [
        { id: "q-1", pergunta: "Disponível aos sábados?", tipo: "sim_nao" },
        { id: "q-2", pergunta: "Anos de experiência?", tipo: "numero" },
      ],
      { "q-1": "sim", "q-2": "3" },
    );
    expect(answers).toEqual([
      {
        questionId: "q-1",
        pergunta: "Disponível aos sábados?",
        tipo: "sim_nao",
        resposta: "sim",
      },
      {
        questionId: "q-2",
        pergunta: "Anos de experiência?",
        tipo: "numero",
        resposta: "3",
      },
    ]);
  });
});
