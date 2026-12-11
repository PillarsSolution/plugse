import { getPrisma } from "@plugse/db";
import { NextResponse, type NextRequest } from "next/server";
import { extractClientIp, publicRateLimiter } from "@/lib/antispam";
import { ApplicationError } from "@/modules/core/candidatura/erros";
import { prepareResumeUpload } from "@/modules/core/candidatura/servico";

const UPLOAD_URL_LIMIT = 10;
const UPLOAD_URL_WINDOW_MS = 10 * 60_000;

export async function POST(request: NextRequest) {
  const clientIp = extractClientIp(request.headers);
  const rl = publicRateLimiter.check(
    "candidatura:upload-url",
    clientIp,
    UPLOAD_URL_LIMIT,
    UPLOAD_URL_WINDOW_MS,
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  if (typeof body.honeypot === "string" && body.honeypot.trim().length > 0) {
    return NextResponse.json({ error: "Não foi possível validar o envio." }, { status: 400 });
  }

  try {
    const result = await prepareResumeUpload(getPrisma(), {
      jobId: typeof body.jobId === "string" ? body.jobId : "",
      fileName: typeof body.fileName === "string" ? body.fileName : "",
      contentType: typeof body.contentType === "string" ? body.contentType : "",
      sizeBytes: typeof body.sizeBytes === "number" ? body.sizeBytes : 0,
    });
    return NextResponse.json(
      {
        uploadUrl: result.uploadUrl,
        resumeKey: result.resumeKey,
        headers: result.headers,
        expiresIn: result.expiresIn,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof ApplicationError) {
      const status = error.code === "JOB_NOT_AVAILABLE" ? 404 : 400;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    return NextResponse.json(
      { error: "Não foi possível preparar o envio do currículo. Tente novamente." },
      { status: 500 },
    );
  }
}
