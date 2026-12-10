import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { CONFIDENTIAL_COMPANY_LABEL } from "./catalogo";
import { buildJobPostingJsonLd, mapEmploymentType, serializeJsonLd } from "./json-ld";
import {
  buildWhatsAppShareUrl,
  generateShortCode,
  jobPublicPath,
  jobQrPath,
  jobShortPath,
} from "./link-curto";
import { isPrefetchRequest, type PublicJobView } from "./publica";
import { encodeQrMatrix, formatInfoBits, gfMul, renderQrPng, rsRemainder } from "./qr-png";

const sampleOpenJob: PublicJobView = {
  id: "job-open-1",
  slug: "atendente-de-loja",
  shortCode: "ab34cd56",
  title: "Atendente de Loja",
  description: "Atendimento ao cliente e operação de caixa.",
  department: "Loja",
  city: "Campinas",
  state: "SP",
  workMode: "ON_SITE",
  regime: "CLT",
  schedule: "INTEGRAL",
  salaryMin: 2100,
  salaryMax: 2500,
  showSalary: true,
  benefits: ["Vale-transporte", "Vale-refeição"],
  isConfidential: false,
  screeningQuestions: [],
  publishedAt: new Date("2026-12-10T14:00:00Z"),
  company: {
    name: "Loja Centro",
    logoUrl: "https://cdn.exemplo.com/loja-centro.png",
    displayName: "Loja Centro",
    isConfidential: false,
  },
};

describe("JSON-LD JobPosting para Google Jobs", () => {
  it("gera JobPosting completo com empresa, local, regime e salário em BRL", () => {
    const ld = buildJobPostingJsonLd(
      sampleOpenJob,
      "https://plugse.com.br/vagas/loja-centro/atendente-de-loja",
    );

    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: "Atendente de Loja",
      employmentType: "FULL_TIME",
      directApply: true,
      hiringOrganization: {
        "@type": "Organization",
        name: "Loja Centro",
        logo: "https://cdn.exemplo.com/loja-centro.png",
      },
      jobLocation: {
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Campinas",
          addressRegion: "SP",
          addressCountry: "BR",
        },
      },
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: "BRL",
        value: {
          "@type": "QuantitativeValue",
          minValue: 2100,
          maxValue: 2500,
          unitText: "MONTH",
        },
      },
    });
  });

  it("marca TELECOMMUTE em vagas remotas, omite salário oculto e protege vaga confidencial", () => {
    const confidentialRemote: PublicJobView = {
      ...sampleOpenJob,
      workMode: "REMOTE",
      city: null,
      state: null,
      regime: "PJ",
      showSalary: false,
      salaryMin: null,
      salaryMax: null,
      isConfidential: true,
      company: {
        name: null,
        logoUrl: null,
        displayName: CONFIDENTIAL_COMPANY_LABEL,
        isConfidential: true,
      },
    };

    const ld = buildJobPostingJsonLd(confidentialRemote, "https://plugse.com.br/vaga/ab34cd56");
    expect(ld.jobLocationType).toBe("TELECOMMUTE");
    expect(ld.employmentType).toBe("CONTRACTOR");
    expect(ld.baseSalary).toBeUndefined();
    expect(ld.hiringOrganization).toEqual({
      "@type": "Organization",
      name: CONFIDENTIAL_COMPANY_LABEL,
    });
    expect(JSON.stringify(ld)).not.toContain("Loja Centro");
    expect(JSON.stringify(ld)).not.toContain("loja-centro");
  });

  it("mapeia regimes brasileiros e escapa tags HTML na serialização JSON-LD", () => {
    expect(mapEmploymentType("CLT", "PARCIAL")).toBe("PART_TIME");
    expect(mapEmploymentType("ESTAGIO", "PARCIAL")).toBe("INTERN");
    expect(mapEmploymentType("TEMPORARIO", "INTEGRAL")).toBe("TEMPORARY");

    const serialized = serializeJsonLd({ description: "Texto </script><script>alert(1)" });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
  });
});

describe("link curto, rota confidencial, WhatsApp e detecção de prefetch", () => {
  it("usa rota sem slug da empresa para vagas confidenciais e wa.me sem revelar empresa", () => {
    const code = generateShortCode();
    expect(code).toMatch(/^[2-9a-hj-km-np-z]{8}$/);
    expect(jobShortPath("ab34cd56")).toBe("/vaga/ab34cd56");
    expect(jobQrPath("ab34cd56", { download: true })).toBe("/vaga/ab34cd56/qr.png?download=1");

    expect(
      jobPublicPath(
        { isConfidential: false, shortCode: "ab34cd56", slug: "vendedor" },
        "empresa-x",
      ),
    ).toBe("/vagas/empresa-x/vendedor");

    const confidentialPath = jobPublicPath(
      { isConfidential: true, shortCode: "ab34cd56", slug: "gerente" },
      "empresa-x",
    );
    expect(confidentialPath).toBe("/vaga/ab34cd56");
    expect(confidentialPath).not.toContain("empresa-x");

    const waConfidential = buildWhatsAppShareUrl({
      title: "Gerente Comercial",
      companyDisplayName: CONFIDENTIAL_COMPANY_LABEL,
      isConfidential: true,
      shareUrl: "https://plugse.com.br/vaga/ab34cd56",
    });
    expect(waConfidential.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(waConfidential)).not.toContain("Loja Centro");
    expect(decodeURIComponent(waConfidential)).toContain("https://plugse.com.br/vaga/ab34cd56");
  });

  it("identifica cabeçalhos de prefetch para não contar visualizações artificiais", () => {
    const normal = new Headers();
    expect(isPrefetchRequest(normal)).toBe(false);

    const routerPrefetch = new Headers({ "next-router-prefetch": "1" });
    expect(isPrefetchRequest(routerPrefetch)).toBe(true);

    const purposePrefetch = new Headers({ purpose: "prefetch" });
    expect(isPrefetchRequest(purposePrefetch)).toBe(true);
  });
});

describe("QR Code ISO/IEC 18004 e exportação em PNG", () => {
  it("cumpre os vetores matemáticos BCH e síndrome Reed-Solomon zero em GF(2^8)", () => {
    // Vetor oficial ISO/IEC 18004 Tabela C.1: nível L (01) + máscara 0 (000) = 0x77c4
    expect(formatInfoBits(0)).toBe(0x77c4);

    const data = new Uint8Array([0x40, 0x54, 0x65, 0x73, 0x74, 0x65, 0x00, 0xec, 0x11]);
    const eccCount = 10;
    const ecc = rsRemainder(data, eccCount);
    const codeword = new Uint8Array([...data, ...ecc]);

    // Polinômio C(x) avaliado em todas as raízes alpha^0 .. alpha^(eccCount-1) deve ser 0
    let alphaPow = 1;
    for (let r = 0; r < eccCount; r++) {
      let evalAtRoot = 0;
      for (const coeff of codeword) {
        evalAtRoot = gfMul(evalAtRoot, alphaPow) ^ coeff;
      }
      expect(evalAtRoot).toBe(0);
      alphaPow = gfMul(alphaPow, 2);
    }
  });

  it("gera matriz QR e arquivo PNG válido com IHDR, IDAT descomprimível e zona silenciosa", () => {
    const url = "https://plugse.com.br/vaga/ab34cd56";
    const matrix = encodeQrMatrix(url);
    expect(matrix.length).toBe(29); // Versão 3 (29x29) para 35 bytes

    // Cantos localizadores 7x7 (topo-esquerdo, topo-direito, base-esquerda)
    expect(matrix[0]!.slice(0, 7)).toEqual([true, true, true, true, true, true, true]);
    expect(matrix[0]!.slice(-7)).toEqual([true, true, true, true, true, true, true]);
    expect(matrix[28]!.slice(0, 7)).toEqual([true, true, true, true, true, true, true]);
    // Módulo escuro fixo em (size - 8, 8)
    expect(matrix[21]![8]).toBe(true);

    // Suporta também URLs longas com múltiplos blocos (versão >= 6)
    const longMatrix = encodeQrMatrix(`https://plugse.com.br/vagas/${"a".repeat(120)}`);
    expect(longMatrix.length).toBeGreaterThanOrEqual(41);

    const scale = 6;
    const margin = 4;
    const png = renderQrPng(url, { scale, margin });

    // Assinatura oficial PNG: 89 50 4E 47 0D 0A 1A 0A
    expect(Array.from(png.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(png.subarray(12, 16).toString("ascii")).toBe("IHDR");

    const expectedDim = (matrix.length + margin * 2) * scale;
    expect(png.readUInt32BE(16)).toBe(expectedDim);
    expect(png.readUInt32BE(20)).toBe(expectedDim);

    // Extrai e descomprime o chunk IDAT para validar os pixels reais
    const idatLen = png.readUInt32BE(33);
    expect(png.subarray(37, 41).toString("ascii")).toBe("IDAT");
    const rawPixels = inflateSync(png.subarray(41, 41 + idatLen));
    const stride = 1 + expectedDim;
    expect(rawPixels.length).toBe(expectedDim * stride);

    // Primeira linha (zona silenciosa) é inteiramente branca (255)
    expect(rawPixels[1]).toBe(255);
    // Primeiro pixel do finder superior-esquerdo em (margin*scale, margin*scale) é preto (0)
    const finderY = margin * scale;
    const finderX = margin * scale;
    expect(rawPixels[finderY * stride + 1 + finderX]).toBe(0);
  });
});
