import { describe, expect, it } from "vitest";
import { safeInternalPath } from "./app-url";

describe("safeInternalPath", () => {
  it("aceita só caminhos internos", () => {
    expect(safeInternalPath("/painel/equipe", "/painel")).toBe("/painel/equipe");
    expect(safeInternalPath("//evil.com", "/painel")).toBe("/painel");
    expect(safeInternalPath("https://evil.com", "/painel")).toBe("/painel");
    expect(safeInternalPath("/\\evil.com", "/painel")).toBe("/painel");
    expect(safeInternalPath(undefined, "/painel")).toBe("/painel");
  });
});
