import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { JobForm } from "./job-form";

const noopAction = async () => ({});

afterEach(cleanup);

describe("JobForm", () => {
  it("renderiza os campos do cadastro e gerencia perguntas rápidas", () => {
    const { container } = render(<JobForm mode="create" action={noopAction} canPublish={true} />);

    expect(screen.getByLabelText(/Título da vaga/i)).toBeTruthy();
    expect(screen.getByLabelText(/Descrição da vaga/i)).toBeTruthy();
    expect(screen.getByLabelText(/Modelo de trabalho/i)).toBeTruthy();
    expect(screen.getByLabelText(/Regime de contratação/i)).toBeTruthy();
    expect(screen.getByLabelText(/Jornada/i)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Ocultar faixa salarial/i })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Vaga confidencial/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Adicionar pergunta/i }));
    const questionInput = screen.getByLabelText("Pergunta 1");
    fireEvent.change(questionInput, {
      target: { value: "Tem disponibilidade para início imediato?" },
    });

    const hidden = container.querySelector(
      'input[name="screeningQuestions"]',
    ) as HTMLInputElement | null;
    expect(hidden?.value).toContain("Tem disponibilidade para início imediato?");

    fireEvent.click(screen.getByRole("button", { name: "Remover pergunta 1" }));
    expect(hidden?.value).toBe("[]");
  });

  it("desabilita a publicação mantendo o rascunho ativo quando o limite do plano foi atingido", () => {
    render(
      <JobForm
        mode="create"
        action={noopAction}
        canPublish={false}
        publishBlockedReason="Sua empresa atingiu o limite de 1 vaga publicada do plano atual."
      />,
    );

    const draftBtn = screen.getByRole("button", { name: "Salvar rascunho" }) as HTMLButtonElement;
    const publishBtn = screen.getByRole("button", { name: "Publicar vaga" }) as HTMLButtonElement;

    expect(draftBtn.disabled).toBe(false);
    expect(publishBtn.disabled).toBe(true);
    expect(screen.getByRole("note").textContent).toMatch(/limite de 1 vaga publicada/);
  });
});
