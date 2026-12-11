import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MENU, PLANOS } from "@/conteudo/site";
import Home from "./page";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("plano=pro-ia") }));
vi.mock("./acoes", () => ({ entrarNaListaDeEspera: vi.fn() }));

afterEach(cleanup);

describe("Home", () => {
  it("tem todas as seções do modelo, na ordem do doc", () => {
    render(<Home />);
    const titulos = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titulos).toEqual([
      "Recrutar não deveria ocupar a semana inteira.",
      "Da vaga publicada à pessoa contratada, em quatro passos.",
      "Feito para quem contrata sem ter um RH grande.",
      "Do outro lado, candidatar-se leva menos de um minuto.",
      "IA que explica, gente que decide.",
      "Seja uma das primeiras empresas a usar o Plugse.",
      "Perguntas frequentes",
    ]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/caminho mais curto/);
  });

  it("destaca o lado do candidato com a candidatura sem conta", () => {
    render(<Home />);
    expect(screen.getByText("Sem conta e sem senha.")).toBeTruthy();
    expect(screen.getByRole("img", { name: /candidatura no celular/ })).toBeTruthy();
    expect(MENU.map((i) => i.href)).toContain("#candidatos");
  });

  it("oculta os planos enquanto mostrarSecao estiver desligado", () => {
    expect(PLANOS.mostrarSecao).toBe(false);
    const { container } = render(<Home />);
    expect(container.querySelector("#planos")).toBeNull();
    expect(screen.queryByText(/R\$/)).toBeNull();
    expect(screen.queryByLabelText(/Plano de interesse/)).toBeNull();
  });

  it("o consentimento vem desmarcado e é obrigatório", () => {
    render(<Home />);
    const caixa = screen.getByRole("checkbox") as HTMLInputElement;
    expect(caixa.checked).toBe(false);
    expect(caixa.required).toBe(true);
  });
});

describe("Mundo", () => {
  it("sem os arquivos do filme, mostra o hero estático com o CTA", async () => {
    const { MUNDO, configMundo } = await import("@/conteudo/mundo");
    expect(MUNDO.pronto).toBe(false);
    render(<Home />);
    expect(
      screen.getAllByRole("link", { name: "Entrar na lista de espera" }).length,
    ).toBeGreaterThan(0);
    const cfg = configMundo();
    expect(cfg.connectors).toHaveLength(cfg.sections.length - 1);
    expect(cfg.sections.at(-1)?.cta?.primary.href).toBe("#lista-de-espera");
  });
});
