// Validação pura dos dados de candidatura, arquivo PDF e respostas rápidas (M2, issue #15).

import { MAX_RESUME_BYTES, PDF_CONTENT_TYPE } from "@/lib/r2";
import { isValidEmail, normalizeEmail } from "@/modules/core/equipe/convite-token";
import type { ScreeningQuestion } from "@/modules/core/vagas/catalogo";
import { ApplicationError } from "./erros";
import { normalizePhoneToE164 } from "./telefone";

export const LGPD_RETENTION_MONTHS = 24;

export function computeLgpdExpiresAt(from: Date = new Date()): Date {
  const expires = new Date(from);
  expires.setMonth(expires.getMonth() + LGPD_RETENTION_MONTHS);
  return expires;
}

export interface UploadUrlInput {
  jobId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export function validateUploadUrlInput(input: UploadUrlInput): UploadUrlInput {
  const jobId = input.jobId.trim();
  if (!jobId) {
    throw new ApplicationError("INVALID_INPUT", "Vaga inválida para envio de currículo.");
  }

  const fileName = input.fileName.trim();
  const contentType = input.contentType.trim().toLowerCase();
  const isPdfType = contentType === PDF_CONTENT_TYPE;
  const isPdfExt = fileName.toLowerCase().endsWith(".pdf");
  if (!isPdfType || !isPdfExt) {
    throw new ApplicationError(
      "INVALID_RESUME",
      "Apenas arquivos em formato PDF são aceitos para o currículo.",
    );
  }

  if (
    !Number.isFinite(input.sizeBytes) ||
    !Number.isInteger(input.sizeBytes) ||
    input.sizeBytes <= 0
  ) {
    throw new ApplicationError("INVALID_RESUME", "O arquivo PDF selecionado está vazio.");
  }
  if (input.sizeBytes > MAX_RESUME_BYTES) {
    throw new ApplicationError("INVALID_RESUME", "O currículo em PDF deve ter no máximo 5 MB.");
  }

  return { jobId, fileName, contentType: PDF_CONTENT_TYPE, sizeBytes: input.sizeBytes };
}

export interface AnsweredQuestion {
  questionId: string;
  pergunta: string;
  tipo: ScreeningQuestion["tipo"];
  resposta: string;
}

export function validateScreeningAnswers(
  questions: readonly ScreeningQuestion[],
  rawAnswers: Record<string, unknown> | null | undefined,
): AnsweredQuestion[] {
  if (questions.length === 0) return [];
  const source = rawAnswers && typeof rawAnswers === "object" ? rawAnswers : {};
  const out: AnsweredQuestion[] = [];

  for (const q of questions) {
    const rawVal = source[q.id];
    const str =
      typeof rawVal === "string"
        ? rawVal.trim()
        : typeof rawVal === "number" && Number.isFinite(rawVal)
          ? String(rawVal)
          : typeof rawVal === "boolean"
            ? rawVal
              ? "sim"
              : "nao"
            : "";

    if (!str) {
      throw new ApplicationError("INVALID_INPUT", "Responda todas as perguntas rápidas da vaga.");
    }

    if (q.tipo === "sim_nao") {
      const lower = str.toLowerCase();
      if (lower !== "sim" && lower !== "nao" && lower !== "não") {
        throw new ApplicationError("INVALID_INPUT", "Selecione Sim ou Não nas perguntas rápidas.");
      }
      out.push({
        questionId: q.id,
        pergunta: q.pergunta,
        tipo: q.tipo,
        resposta: lower === "sim" ? "sim" : "nao",
      });
    } else if (q.tipo === "numero") {
      const num = Number(str.replace(",", "."));
      if (!Number.isFinite(num) || num < 0) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "Informe um número válido nas perguntas rápidas.",
        );
      }
      out.push({ questionId: q.id, pergunta: q.pergunta, tipo: q.tipo, resposta: String(num) });
    } else {
      if (str.length > 500) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "Cada resposta rápida deve ter no máximo 500 caracteres.",
        );
      }
      out.push({ questionId: q.id, pergunta: q.pergunta, tipo: q.tipo, resposta: str });
    }
  }

  return out;
}

export interface ValidatedCandidateFields {
  name: string;
  email: string;
  phone: string;
}

export function validateCandidateFields(input: {
  name: string;
  email: string;
  phone: string;
  lgpdConsent: boolean;
  honeypot?: string | null;
}): ValidatedCandidateFields {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new ApplicationError("SPAM_BLOCKED");
  }

  if (input.lgpdConsent !== true) {
    throw new ApplicationError("LGPD_CONSENT_REQUIRED");
  }

  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2) {
    throw new ApplicationError("INVALID_INPUT", "Informe seu nome completo.");
  }
  if (name.length > 120) {
    throw new ApplicationError("INVALID_INPUT", "O nome deve ter no máximo 120 caracteres.");
  }

  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    throw new ApplicationError("INVALID_INPUT", "Informe um e-mail válido.");
  }

  const phone = normalizePhoneToE164(input.phone);
  if (!phone) {
    throw new ApplicationError(
      "INVALID_INPUT",
      "Informe um telefone ou WhatsApp válido com DDD (ex.: 11 99999-0000).",
    );
  }

  return { name, email, phone };
}
