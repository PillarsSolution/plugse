import { getPrisma } from "@plugse/db";
import { NextResponse, type NextRequest } from "next/server";
import {
  extractClientIp,
  publicRateLimiter,
  TURNSTILE_APPLY_ACTION,
  verifyTurnstileCaptcha,
} from "@/lib/antispam";
import { ApplicationError } from "@/modules/core/candidatura/erros";
import { submitPublicApplication } from "@/modules/core/candidatura/servico";

const SUBMIT_LIMIT = 5;
const SUBMIT_WINDOW_MS = 10 * 60_000;

export async function POST(request: NextRequest) {
  const clientIp = extractClientIp(request.headers);
  const rl = publicRateLimiter.check(
    "candidatura:submit",
    clientIp,
    SUBMIT_LIMIT,
    SUBMIT_WINDOW_MS,
  );
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.",
        code: "RATE_LIMITED",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const honeypot = typeof body.honeypot === "string" ? body.honeypot : "";
  if (honeypot.trim().length > 0) {
    return NextResponse.json(
      { error: "Não foi possível validar o envio.", code: "SPAM_BLOCKED" },
      { status: 400 },
    );
  }

  const captcha = await verifyTurnstileCaptcha({
    token: typeof body.turnstileToken === "string" ? body.turnstileToken : "",
    remoteIp: clientIp,
    expectedAction: TURNSTILE_APPLY_ACTION,
  });
  if (!captcha.ok) {
    return NextResponse.json({ error: captcha.message, code: "SPAM_BLOCKED" }, { status: 403 });
  }

  try {
    const result = await submitPublicApplication(getPrisma(), {
      jobId: typeof body.jobId === "string" ? body.jobId : "",
      name: typeof body.name === "string" ? body.name : "",
      email: typeof body.email === "string" ? body.email : "",
      phone: typeof body.phone === "string" ? body.phone : "",
      resumeKey: typeof body.resumeKey === "string" ? body.resumeKey : "",
      answers:
        body.answers && typeof body.answers === "object" && !Array.isArray(body.answers)
          ? (body.answers as Record<string, unknown>)
          : null,
      lgpdConsent: body.lgpdConsent === true,
      honeypot,
    });

    return NextResponse.json(
      {
        ok: true,
        applicationId: result.applicationId,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ApplicationError) {
      const status =
        error.code === "ALREADY_APPLIED" ? 409 : error.code === "JOB_NOT_AVAILABLE" ? 404 : 400;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    return NextResponse.json(
      { error: "Ocorreu um erro ao registrar sua candidatura. Tente novamente em instantes." },
      { status: 500 },
    );
  }
}
