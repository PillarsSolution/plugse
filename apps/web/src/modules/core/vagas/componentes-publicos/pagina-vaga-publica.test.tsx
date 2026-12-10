import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CONFIDENTIAL_COMPANY_LABEL } from "../catalogo";
import type { PublicJobView } from "../publica";
import { PaginaVagaPublica } from "./pagina-vaga-publica";

afterEach(cleanup);

const openJob: PublicJobView = {
  id: "job-1",
  slug: "vendedor-de-loja",
  shortCode: "k9x4m2p8",
  title: "Vendedor de Loja",
  description: "Atendimento consultivo, organização de vitrine e metas.",
  department: "Comercial",
  city: "Belo Horizonte",
  state: "MG",
  workMode: "ON_SITE",
  regime: "CLT",
  schedule: "INTEGRAL",
  salaryMin: 2200,
  salaryMax: 2800,
  showSalary: true,
  benefits: ["Vale-transporte", "Comissão"],
  isConfidential: false,
  screeningQuestions: [],
  publishedAt: new Date("2026-12-10T12:00:00Z"),
  company: {
    name: "Casa Mineira",
    logoUrl: "https://cdn.exemplo.com/casa-mineira.png",
    displayName: "Casa Mineira",
    isConfidential: false,
  },
};

describe("PaginaVagaPublica", () => {
  it("renderiza vaga aberta com botão de candidatura, JSON-LD, WhatsApp e QR Code PNG baixável", () => {
    const { container } = render(
      <PaginaVagaPublica
        job={openJob}
        canonicalUrl="https://plugse.com.br/vagas/casa-mineira/vendedor-de-loja"
        shortUrl="https://plugse.com.br/vaga/k9x4m2p8"
        careerPageHref="/vagas/casa-mineira"
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Vendedor de Loja" })).toBeTruthy();
    expect(screen.getByText("Casa Mineira")).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: /Ver todas as vagas de Casa Mineira/i })
        .getAttribute("href"),
    ).toBe("/vagas/casa-mineira");

    const applyCta = screen.getByRole("link", { name: /Candidatar-se a esta vaga/i });
    expect(applyCta.getAttribute("href")).toBe("#candidatura");

    const waLink = screen.getByRole("link", { name: /Compartilhar no WhatsApp/i });
    expect(waLink.getAttribute("href")?.startsWith("https://wa.me/?text=")).toBe(true);

    const qrDownload = screen.getByRole("link", { name: /Baixar QR Code \(PNG\)/i });
    expect(qrDownload.getAttribute("href")).toBe("/vaga/k9x4m2p8/qr.png?download=1");
    expect(qrDownload.getAttribute("download")).toBe("qr-vaga-vendedor-de-loja.png");

    const ldScript = container.querySelector('script[type="application/ld+json"]');
    expect(ldScript).not.toBeNull();
    const parsedLd = JSON.parse(ldScript!.textContent!);
    expect(parsedLd["@type"]).toBe("JobPosting");
    expect(parsedLd.hiringOrganization.name).toBe("Casa Mineira");
  });

  it("oculta qualquer referência à empresa em vaga confidencial", () => {
    const confidentialJob: PublicJobView = {
      ...openJob,
      isConfidential: true,
      company: {
        name: null,
        logoUrl: null,
        displayName: CONFIDENTIAL_COMPANY_LABEL,
        isConfidential: true,
      },
    };

    const { container } = render(
      <PaginaVagaPublica
        job={confidentialJob}
        canonicalUrl="https://plugse.com.br/vaga/k9x4m2p8"
        shortUrl="https://plugse.com.br/vaga/k9x4m2p8"
        careerPageHref={null}
      />,
    );

    expect(screen.getByText(CONFIDENTIAL_COMPANY_LABEL)).toBeTruthy();
    expect(screen.getByText("Processo confidencial")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Ver todas as vagas/i })).toBeNull();

    const qrDownload = screen.getByRole("link", { name: /Baixar QR Code \(PNG\)/i });
    expect(qrDownload.getAttribute("download")).toBe("qr-vaga-k9x4m2p8.png");

    expect(container.innerHTML).not.toContain("Casa Mineira");
    expect(container.innerHTML).not.toContain("casa-mineira");
  });
});
