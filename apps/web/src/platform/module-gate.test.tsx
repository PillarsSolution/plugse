import { resolveEntitlements } from "@plugse/platform/entitlements";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { registry } from "@/modules";
import { EntitlementsProvider } from "./entitlements-context";
import { ModuleGate } from "./module-gate";

const ent = resolveEntitlements({
  registry,
  organizationId: "org-1",
  plan: "START",
  planRows: [{ moduleKey: "triagem-ia", enabled: true, limits: { triagens: 30 } }],
  overrides: [],
});

afterEach(cleanup);

const renderGate = (module: string, fallback?: React.ReactNode) =>
  render(
    <EntitlementsProvider value={ent}>
      <ModuleGate module={module} fallback={fallback}>
        <span>conteúdo</span>
      </ModuleGate>
    </EntitlementsProvider>,
  );

describe("ModuleGate", () => {
  it("mostra o conteúdo de módulo ativo", () => {
    renderGate("triagem-ia");
    expect(screen.getByText("conteúdo")).toBeTruthy();
  });

  it("mostra convite para upgrade em módulo desligado", () => {
    renderGate("feedback-auto");
    expect(screen.queryByText("conteúdo")).toBeNull();
    expect(screen.getByRole("note").textContent).toMatch(/não está no seu plano/);
  });

  it("esconde tudo com fallback={null}", () => {
    const { container } = renderGate("feedback-auto", null);
    expect(container.textContent).toBe("");
  });
});

describe("registro de módulos do app", () => {
  it("tem os módulos do piloto e o core sempre ligado", () => {
    expect(registry.keys()).toEqual(["core", "triagem-ia", "feedback-auto"]);
    expect(ent.modules.core?.enabled).toBe(true);
  });
});

describe("catálogo de planos", () => {
  it("cobre todos os módulos registrados no app", async () => {
    const { DEFAULT_PLAN_CATALOG } = await import("@plugse/platform/catalog");
    const keys = DEFAULT_PLAN_CATALOG.map((c) => c.moduleKey);
    for (const k of registry.keys()) expect(keys).toContain(k);
  });
});
