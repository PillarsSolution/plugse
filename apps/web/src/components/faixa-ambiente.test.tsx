import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FaixaAmbiente } from "./faixa-ambiente";

describe("FaixaAmbiente", () => {
  it("aparece fora da produção", () => {
    render(<FaixaAmbiente ambiente="homologacao" />);
    expect(screen.getByRole("note").textContent).toContain("Homologação");
  });

  it("não aparece em produção", () => {
    const { container } = render(<FaixaAmbiente ambiente="producao" />);
    expect(container.innerHTML).toBe("");
  });
});
