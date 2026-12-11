import { NextResponse, type NextRequest } from "next/server";
import { resolverAmbiente } from "@/lib/ambiente";
import {
  hasPdfMagicBytes,
  MAX_RESUME_BYTES,
  PDF_CONTENT_TYPE,
  saveLocalUploadedResume,
  verifyLocalUploadToken,
} from "@/lib/r2";

/**
 * Receptor assinado de upload local usado exclusivamente fora de produção quando as chaves do R2
 * não estão configuradas. Aplica as mesmas travas de segurança do R2 (PDF real até 5 MB).
 */
export async function PUT(request: NextRequest) {
  if (resolverAmbiente() === "producao") {
    return new NextResponse("Not Found", { status: 404 });
  }

  const key = request.nextUrl.searchParams.get("key") ?? "";
  const exp = Number(request.nextUrl.searchParams.get("exp") ?? "");
  const sig = request.nextUrl.searchParams.get("sig") ?? "";

  if (!key || !verifyLocalUploadToken(key, exp, sig)) {
    return NextResponse.json({ error: "URL de upload inválida ou expirada." }, { status: 403 });
  }

  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    ?.trim()
    .toLowerCase();
  if (contentType !== PDF_CONTENT_TYPE) {
    return NextResponse.json({ error: "Apenas arquivos PDF são aceitos." }, { status: 415 });
  }

  const buffer = new Uint8Array(await request.arrayBuffer());
  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_RESUME_BYTES) {
    return NextResponse.json({ error: "O currículo deve ter até 5 MB." }, { status: 413 });
  }
  if (!hasPdfMagicBytes(buffer)) {
    return NextResponse.json({ error: "Arquivo PDF inválido." }, { status: 400 });
  }

  await saveLocalUploadedResume(key, buffer);
  return new NextResponse(null, { status: 200 });
}
