"use client";

import { buttonClass, Field } from "@plugse/ui";
import Script from "next/script";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { ScreeningQuestion } from "@/modules/core/vagas/catalogo";
import s from "./candidatura.module.css";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const PDF_HEADER = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // "%PDF-"

type TurnstileWidgetId = string;
interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      appearance?: "always" | "execute" | "interaction-only";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => TurnstileWidgetId;
  reset: (widgetId: TurnstileWidgetId) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

async function checkFileHeaderIsPdf(file: File): Promise<boolean> {
  try {
    const buf = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (buf.length < PDF_HEADER.length) return false;
    return PDF_HEADER.every((b, idx) => buf[idx] === b);
  } catch {
    return false;
  }
}

export interface FormularioCandidaturaProps {
  jobId: string;
  jobTitle: string;
  screeningQuestions: readonly ScreeningQuestion[];
  turnstileSiteKey?: string;
}

export function FormularioCandidatura({
  jobId,
  jobTitle,
  screeningQuestions,
  turnstileSiteKey,
}: FormularioCandidaturaProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [step, setStep] = useState<"idle" | "uploading" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<TurnstileWidgetId | null>(null);
  const siteKey = turnstileSiteKey?.trim() ?? "";

  const initTurnstile = () => {
    if (!siteKey || !turnstileContainerRef.current || widgetIdRef.current !== null) return;
    if (!window.turnstile) return;
    widgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
      sitekey: siteKey,
      action: "job_apply",
      appearance: "interaction-only",
      callback: (token) => setTurnstileToken(token),
      "expired-callback": () => setTurnstileToken(""),
      "error-callback": () => setTurnstileToken(""),
    });
  };

  const resetTurnstile = () => {
    if (widgetIdRef.current !== null && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      setTurnstileToken("");
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const chosen = e.target.files?.[0] ?? null;
    if (!chosen) {
      setFile(null);
      setFileError(null);
      return;
    }

    const isPdfName = chosen.name.toLowerCase().endsWith(".pdf");
    const isPdfMime = !chosen.type || chosen.type === "application/pdf";
    if (!isPdfName || !isPdfMime) {
      setFile(null);
      setFileError("Selecione apenas arquivo em formato PDF (.pdf).");
      e.target.value = "";
      return;
    }

    if (chosen.size <= 0 || chosen.size > MAX_BYTES) {
      setFile(null);
      setFileError("O currículo em PDF deve ter no máximo 5 MB.");
      e.target.value = "";
      return;
    }

    const validHeader = await checkFileHeaderIsPdf(chosen);
    if (!validHeader) {
      setFile(null);
      setFileError("Este arquivo não parece ser um PDF válido. Exporte seu currículo como PDF.");
      e.target.value = "";
      return;
    }

    setFileError(null);
    setFile(chosen);
  };

  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!file) {
      setFileError("Anexe seu currículo em PDF (até 5 MB).");
      return;
    }
    if (!lgpdConsent) {
      setError("Marque a autorização LGPD para enviar sua candidatura.");
      return;
    }
    if (siteKey && !turnstileToken) {
      setError("Aguardando validação anti-spam. Tente enviar novamente em um segundo.");
      return;
    }

    try {
      setStep("uploading");
      const urlRes = await fetch("/api/candidaturas/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          fileName: file.name,
          contentType: "application/pdf",
          sizeBytes: file.size,
          honeypot,
        }),
      });
      const urlData = (await urlRes.json()) as {
        uploadUrl?: string;
        resumeKey?: string;
        headers?: Record<string, string>;
        error?: string;
      };
      if (!urlRes.ok || !urlData.uploadUrl || !urlData.resumeKey) {
        throw new Error(urlData.error ?? "Não foi possível preparar o envio do PDF.");
      }

      const putRes = await fetch(urlData.uploadUrl, {
        method: "PUT",
        headers: urlData.headers ?? { "Content-Type": "application/pdf" },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("Falha ao enviar o PDF do currículo. Confira sua conexão e tente de novo.");
      }

      setStep("submitting");
      const applyRes = await fetch("/api/candidaturas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          name,
          email,
          phone,
          resumeKey: urlData.resumeKey,
          answers,
          lgpdConsent,
          honeypot,
          turnstileToken,
        }),
      });
      const applyData = (await applyRes.json()) as { ok?: boolean; error?: string };
      if (!applyRes.ok || !applyData.ok) {
        throw new Error(applyData.error ?? "Não foi possível concluir sua candidatura.");
      }

      setStep("done");
    } catch (err) {
      setStep("idle");
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao enviar candidatura. Tente de novo.",
      );
    } finally {
      resetTurnstile();
    }
  };

  if (step === "done") {
    return (
      <div role="status" className={s.successCard}>
        <h3 className={s.successTitle}>Candidatura enviada com sucesso!</h3>
        <p className={s.successText}>
          Recebemos seu currículo para a vaga <strong>{jobTitle}</strong>. Você receberá as
          atualizações das próximas etapas diretamente no seu e-mail.
        </p>
      </div>
    );
  }

  const busy = step === "uploading" || step === "submitting";

  return (
    <>
      {siteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onReady={initTurnstile}
        />
      )}

      <form onSubmit={handleSubmit} className={s.form} noValidate={false}>
        {error && (
          <p role="alert" className={s.alertError}>
            {error}
          </p>
        )}

        {/* Campo honeypot invisível para bloqueio de bots automatizados */}
        <div className="pl-sr-only" aria-hidden="true">
          <label>
            Não preencha este campo
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </label>
        </div>

        <Field label="Nome completo">
          <input
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Como você prefere ser chamado(a)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
          />
        </Field>

        <div className={s.grid2}>
          <Field label="E-mail">
            <input
              name="email"
              type="email"
              inputMode="email"
              required
              autoComplete="email"
              placeholder="voce@exemplo.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
            />
          </Field>

          <Field label="Telefone / WhatsApp com DDD">
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              placeholder="(11) 99999-0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={busy}
            />
          </Field>
        </div>

        <div className={`${s.fileDrop} ${fileError ? s.fileDropError : ""}`}>
          <label className="pl-field__label" htmlFor={`curriculo-${jobId}`}>
            Currículo em PDF (até 5 MB)
          </label>
          <input
            id={`curriculo-${jobId}`}
            name="resume"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            disabled={busy}
            className={s.fileInput}
          />
          {file && !fileError && (
            <p className={s.fileMeta}>
              Arquivo pronto: <strong>{file.name}</strong> ({formatBytes(file.size)})
            </p>
          )}
          {!file && !fileError && (
            <p className={s.fileMeta}>Somente arquivo .pdf com tamanho máximo de 5 MB.</p>
          )}
          {fileError && (
            <p role="alert" className={s.fileError}>
              {fileError}
            </p>
          )}
        </div>

        {screeningQuestions.length > 0 && (
          <div className={s.questionsGroup}>
            <h3 className={s.questionsTitle}>Perguntas rápidas</h3>
            {screeningQuestions.map((q) => {
              const currentVal = answers[q.id] ?? "";
              if (q.tipo === "sim_nao") {
                return (
                  <fieldset key={q.id} className={s.yesNoBlock}>
                    <legend className={s.yesNoLegend}>{q.pergunta}</legend>
                    <div className={s.yesNoOptions}>
                      {(
                        [
                          { val: "sim", label: "Sim" },
                          { val: "nao", label: "Não" },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.val}
                          className={`${s.yesNoChoice} ${currentVal === opt.val ? s.yesNoChoiceSelected : ""}`}
                        >
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            value={opt.val}
                            required
                            checked={currentVal === opt.val}
                            onChange={() => setAnswer(q.id, opt.val)}
                            disabled={busy}
                            className="pl-check"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                );
              }

              if (q.tipo === "numero") {
                return (
                  <Field key={q.id} label={q.pergunta}>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step="any"
                      required
                      value={currentVal}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                      disabled={busy}
                    />
                  </Field>
                );
              }

              return (
                <Field key={q.id} label={q.pergunta}>
                  <input
                    type="text"
                    required
                    maxLength={500}
                    value={currentVal}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    disabled={busy}
                  />
                </Field>
              );
            })}
          </div>
        )}

        <label className={s.consentLabel}>
          <input
            type="checkbox"
            name="lgpdConsent"
            required
            checked={lgpdConsent}
            onChange={(e) => setLgpdConsent(e.target.checked)}
            disabled={busy}
            className={`pl-check ${s.consentCheck}`}
          />
          <span>
            Autorizo o tratamento dos meus dados pessoais e do meu currículo para participar deste
            processo seletivo e permanecer no banco de talentos da empresa por 24 meses, nos termos
            da LGPD.
          </span>
        </label>

        {siteKey && <div ref={turnstileContainerRef} />}

        <button type="submit" className={`${buttonClass()} ${s.submitBtn}`} disabled={busy}>
          {step === "uploading"
            ? "Enviando currículo..."
            : step === "submitting"
              ? "Concluindo candidatura..."
              : "Enviar candidatura"}
        </button>
      </form>
    </>
  );
}
