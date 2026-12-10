// @vitest-environment node
import { createPrismaClient, type PrismaClient } from "@plugse/db";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET } from "./route";

const hasDb = Boolean(process.env.DATABASE_URL);
const SLUG = "teste-qr-route";

describe.skipIf(!hasDb)("GET /vaga/[code]/qr.png", () => {
  const prisma: PrismaClient = hasDb ? createPrismaClient() : (undefined as never);
  const publishedCode = "qrpub234";
  const draftCode = "qrdft567";

  beforeAll(async () => {
    await prisma.organization.deleteMany({ where: { slug: SLUG } });
    const org = await prisma.organization.create({
      data: { name: "Empresa QR", slug: SLUG, plan: "ESSENCIAL" },
    });
    await prisma.job.create({
      data: {
        organizationId: org.id,
        title: "Vaga Publicada QR",
        slug: "vaga-publicada-qr",
        shortCode: publishedCode,
        description: "Descrição da vaga publicada para teste do QR.",
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
    await prisma.job.create({
      data: {
        organizationId: org.id,
        title: "Vaga Rascunho QR",
        slug: "vaga-rascunho-qr",
        shortCode: draftCode,
        description: "Rascunho não deve gerar QR público.",
        status: "DRAFT",
      },
    });
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { slug: SLUG } });
    await prisma.$disconnect();
  });

  it("retorna PNG baixável com Content-Disposition attachment para vaga publicada e 404 para rascunho", async () => {
    const reqDownload = new NextRequest(
      `http://localhost:3000/vaga/${publishedCode}/qr.png?download=1`,
    );
    const res = await GET(reqDownload, { params: Promise.resolve({ code: publishedCode }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("content-disposition")).toBe(
      'attachment; filename="qr-vaga-vaga-publicada-qr.png"',
    );

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(bytes.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);

    const reqDraft = new NextRequest(`http://localhost:3000/vaga/${draftCode}/qr.png`);
    const resDraft = await GET(reqDraft, { params: Promise.resolve({ code: draftCode }) });
    expect(resDraft.status).toBe(404);
  });
});
