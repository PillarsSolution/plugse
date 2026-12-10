// Endereços públicos, link curto, QR Code e compartilhamento no WhatsApp (M1, issue #14).
// Vagas confidenciais usam exclusivamente /vaga/<shortCode>, sem o slug da empresa na URL.

import { randomBytes } from "node:crypto";

const SHORT_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const SHORT_CODE_LENGTH = 8;

/** Gera um código curto legível (8 caracteres minúsculos, sem 0/O/1/l/i ambíguos). */
export function generateShortCode(): string {
  const bytes = randomBytes(SHORT_CODE_LENGTH);
  let out = "";
  for (let i = 0; i < SHORT_CODE_LENGTH; i++) {
    out += SHORT_CODE_ALPHABET[bytes[i]! % SHORT_CODE_ALPHABET.length];
  }
  return out;
}

/** Caminho do link curto da vaga (também é a rota canônica de vagas confidenciais). */
export function jobShortPath(shortCode: string): string {
  return `/vaga/${encodeURIComponent(shortCode)}`;
}

/**
 * Caminho público principal da vaga:
 * - confidencial -> `/vaga/<shortCode>` (sem revelar o slug da empresa);
 * - aberta -> `/vagas/<orgSlug>/<jobSlug>`.
 */
export function jobPublicPath(
  job: { isConfidential: boolean; shortCode: string; slug: string },
  orgSlug: string,
): string {
  if (job.isConfidential) return jobShortPath(job.shortCode);
  return `/vagas/${encodeURIComponent(orgSlug)}/${encodeURIComponent(job.slug)}`;
}

/** Caminho da imagem PNG do QR Code da vaga (com opção de download direto). */
export function jobQrPath(shortCode: string, options?: { download?: boolean }): string {
  const base = `/vaga/${encodeURIComponent(shortCode)}/qr.png`;
  return options?.download ? `${base}?download=1` : base;
}

/** Link oficial wa.me para compartilhar a vaga no WhatsApp sem vazar empresa confidencial. */
export function buildWhatsAppShareUrl(input: {
  title: string;
  companyDisplayName: string;
  isConfidential: boolean;
  shareUrl: string;
}): string {
  const headline = input.isConfidential
    ? `Vaga aberta: ${input.title}`
    : `Vaga aberta na ${input.companyDisplayName}: ${input.title}`;
  const text = `${headline}\nVeja os detalhes e candidate-se: ${input.shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
