import { describe, expect, it } from "vitest";
import { getLimit, isModuleEnabled, resolveEntitlements } from "./entitlements";
import { testRegistry as registry } from "./test-registry";

const base = { registry, organizationId: "org-1", plan: "ESSENCIAL" };
const now = new Date("2026-12-10T12:00:00Z");

describe("resolveEntitlements", () => {
  it("liga o core mesmo sem linha no plano", () => {
    const ent = resolveEntitlements({ ...base, planRows: [], overrides: [], now });
    expect(isModuleEnabled(ent, "core")).toBe(true);
    expect(isModuleEnabled(ent, "triagem-ia")).toBe(false);
  });

  it("usa os módulos e limites do plano", () => {
    const ent = resolveEntitlements({
      ...base,
      planRows: [{ moduleKey: "triagem-ia", enabled: true, limits: { triagens: 150 } }],
      overrides: [],
      now,
    });
    expect(isModuleEnabled(ent, "triagem-ia")).toBe(true);
    expect(getLimit(ent, "triagem-ia", "triagens")).toBe(150);
    expect(ent.modules["triagem-ia"]?.source).toBe("plan");
  });

  it("a exceção da empresa vence o plano e mescla os limites", () => {
    const ent = resolveEntitlements({
      ...base,
      planRows: [
        { moduleKey: "triagem-ia", enabled: true, limits: { triagens: 150 } },
        { moduleKey: "feedback-auto", enabled: true, limits: {} },
      ],
      overrides: [
        { moduleKey: "triagem-ia", enabled: true, limits: { triagens: null }, expiresAt: null },
        { moduleKey: "feedback-auto", enabled: false, limits: null, expiresAt: null },
      ],
      now,
    });
    expect(getLimit(ent, "triagem-ia", "triagens")).toBeNull(); // ilimitado no piloto
    expect(isModuleEnabled(ent, "feedback-auto")).toBe(false);
    expect(ent.modules["feedback-auto"]?.source).toBe("override");
  });

  it("ignora exceção expirada", () => {
    const ent = resolveEntitlements({
      ...base,
      planRows: [],
      overrides: [
        {
          moduleKey: "feedback-auto",
          enabled: true,
          limits: null,
          expiresAt: new Date("2026-12-01T00:00:00Z"),
        },
      ],
      now,
    });
    expect(isModuleEnabled(ent, "feedback-auto")).toBe(false);
  });

  it("desliga módulo cuja dependência está desligada", () => {
    const ent = resolveEntitlements({
      ...base,
      planRows: [{ moduleKey: "banco-talentos", enabled: true, limits: {} }],
      overrides: [],
      now,
    });
    expect(isModuleEnabled(ent, "banco-talentos")).toBe(false);
    expect(ent.modules["banco-talentos"]?.blockedBy).toBe("triagem-ia");
  });

  it("ignora chaves do banco que não existem no código e limites inválidos", () => {
    const ent = resolveEntitlements({
      ...base,
      planRows: [
        { moduleKey: "nao-existe", enabled: true, limits: {} },
        { moduleKey: "triagem-ia", enabled: true, limits: { triagens: "muitas", x: -1 } },
      ],
      overrides: [],
      now,
    });
    expect(ent.modules["nao-existe"]).toBeUndefined();
    expect(getLimit(ent, "triagem-ia", "triagens")).toBeUndefined();
  });

  it("é serializável (pode ir do servidor para o cliente)", () => {
    const ent = resolveEntitlements({ ...base, planRows: [], overrides: [], now });
    expect(JSON.parse(JSON.stringify(ent))).toEqual(ent);
  });
});
