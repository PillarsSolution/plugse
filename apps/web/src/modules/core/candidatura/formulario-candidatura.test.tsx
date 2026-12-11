import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FormularioCandidatura } from "./formulario-candidatura";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("FormularioCandidatura (fluxo mobile de 60 segundos)", () => {
  it("rejeita arquivo que não seja PDF e conclui candidatura com upload direto por URL assinada", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/candidaturas/upload-url") {
        return new Response(
          JSON.stringify({
            uploadUrl: "https://r2.exemplo.com/upload-assinado",
            resumeKey: "curriculos/org-1/job-1/arq-1.pdf",
            headers: { "Content-Type": "application/pdf" },
            expiresIn: 600,
          }),
          { status: 200 },
        );
      }
      if (url === "https://r2.exemplo.com/upload-assinado" && init?.method === "PUT") {
        return new Response(null, { status: 200 });
      }
      if (url === "/api/candidaturas" && init?.method === "POST") {
        return new Response(JSON.stringify({ ok: true, applicationId: "app-123" }), {
          status: 201,
        });
      }
      return new Response("Not Found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <FormularioCandidatura
        jobId="job-1"
        jobTitle="Atendente de Loja"
        screeningQuestions={[
          { id: "q-1", pergunta: "Disponibilidade aos sábados?", tipo: "sim_nao" },
        ]}
      />,
    );

    const fileInput = screen.getByLabelText(/Currículo em PDF/i) as HTMLInputElement;

    // Arquivo não-PDF é barrado imediatamente no cliente
    const badFile = new File(["conteudo"], "curriculo.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByRole("alert")).toBeTruthy();

    // Arquivo PDF válido com assinatura %PDF-
    const validPdf = new File(["%PDF-1.7 curriculo de teste"], "curriculo-ana.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(fileInput, { target: { files: [validPdf] } });
    await waitFor(() => {
      expect(screen.getByText(/curriculo-ana\.pdf/i)).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText(/Nome completo/i), {
      target: { value: "Ana Paula Costa" },
    });
    fireEvent.change(screen.getByLabelText(/E-mail/i), {
      target: { value: "ana@exemplo.com.br" },
    });
    fireEvent.change(screen.getByLabelText(/Telefone \/ WhatsApp/i), {
      target: { value: "(11) 99876-5432" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Sim" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Autorizo o tratamento/i }));

    fireEvent.click(screen.getByRole("button", { name: "Enviar candidatura" }));

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toMatch(/Candidatura enviada com sucesso/i);
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
