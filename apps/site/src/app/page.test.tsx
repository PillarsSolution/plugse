import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PLANOS } from "@/conteudo/site";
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
      "IA que explica, gente que decide.",
      "Comece grátis e cresça quando precisar.",
      "Seja uma das primeiras empresas a usar o Plugse.",
      "Perguntas frequentes",
    ]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/caminho mais curto/);
  });

  it("mostra os planos sem preço enquanto mostrarPrecos estiver desligado", () => {
    expect(PLANOS.mostrarPrecos).toBe(false);
    const { container } = render(<Home />);
    const planos = container.querySelector("#planos")!;
    expect(within(planos as HTMLElement).queryByText(/R\$/)).toBeNull();
    expect(within(planos as HTMLElement).getAllByText(PLANOS.precoOculto)).toHaveLength(
      2 * PLANOS.lista.length,
    );
  });

  it("cada plano leva à lista de espera com o plano escolhido", () => {
    const { container } = render(<Home />);
    const links = [...container.querySelectorAll("[data-plano] a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(links).toEqual(PLANOS.lista.map((p) => `?plano=${p.chave}#lista-de-espera`));
  });

  it("o formulário vem com o plano da URL e o consentimento desmarcado", () => {
    render(<Home />);
    expect((screen.getByLabelText(/Plano de interesse/) as HTMLSelectElement).value).toBe("pro-ia");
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
