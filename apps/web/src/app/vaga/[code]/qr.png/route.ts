import { getPrisma } from "@plugse/db";
import type { NextRequest } from "next/server";
import { appUrl } from "@/lib/app-url";
import { jobShortPath } from "@/modules/core/vagas/link-curto";
import { getPublishedJobForQr } from "@/modules/core/vagas/publica";
import { renderQrPng } from "@/modules/core/vagas/qr-png";

export async function GET(request: NextRequest, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const job = await getPublishedJobForQr(getPrisma(), code);
  if (!job) {
    return new Response("Vaga não encontrada.", { status: 404 });
  }

  const shortUrl = appUrl(jobShortPath(job.shortCode));
  const png = renderQrPng(shortUrl, { scale: 8, margin: 4 });
  const filename = job.isConfidential ? `qr-vaga-${job.shortCode}.png` : `qr-vaga-${job.slug}.png`;
  const isDownload = request.nextUrl.searchParams.get("download") === "1";
  const disposition = isDownload ? "attachment" : "inline";

  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
