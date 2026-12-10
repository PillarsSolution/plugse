import { describe, expect, it } from "vitest";
import { formatCnpj, isValidCnpj } from "./cnpj";
import {
  hashInvitationToken,
  generateInvitationToken,
  invitationExpiresAt,
  normalizeEmail,
} from "./convite-token";
import { canChangeRole, canInvite, canManageInvitations, canRemoveMember } from "./papeis";
import { slugify, slugProblem } from "./slug";

describe("papéis", () => {
  it("Proprietário e Administrador convidam Administradores e Recrutadores", () => {
    for (const actor of ["OWNER", "ADMIN"] as const) {
      expect(canInvite(actor, "ADMIN")).toBe(true);
      expect(canInvite(actor, "RECRUITER")).toBe(true);
      expect(canInvite(actor, "OWNER")).toBe(false);
      expect(canInvite(actor, "HIRING_MANAGER")).toBe(false);
    }
  });

  it("Recrutador não convida nem gerencia convites", () => {
    expect(canInvite("RECRUITER", "RECRUITER")).toBe(false);
    expect(canManageInvitations("RECRUITER")).toBe(false);
  });

  it("só o Proprietário troca papéis, e nunca o do Proprietário", () => {
    expect(canChangeRole("OWNER", "RECRUITER", "ADMIN")).toBe(true);
    expect(canChangeRole("OWNER", "ADMIN", "RECRUITER")).toBe(true);
    expect(canChangeRole("OWNER", "OWNER", "ADMIN")).toBe(false);
    expect(canChangeRole("OWNER", "ADMIN", "OWNER")).toBe(false);
    expect(canChangeRole("ADMIN", "RECRUITER", "ADMIN")).toBe(false);
  });

  it("remoção: Proprietário remove qualquer um menos a si; Administrador só Recrutadores", () => {
    expect(canRemoveMember("OWNER", "ADMIN", false)).toBe(true);
    expect(canRemoveMember("OWNER", "OWNER", true)).toBe(false);
    expect(canRemoveMember("ADMIN", "RECRUITER", false)).toBe(true);
    expect(canRemoveMember("ADMIN", "ADMIN", false)).toBe(false);
    expect(canRemoveMember("ADMIN", "OWNER", false)).toBe(false);
    expect(canRemoveMember("RECRUITER", "RECRUITER", false)).toBe(false);
  });
});

describe("CNPJ", () => {
  it("valida CNPJ numérico", () => {
    expect(isValidCnpj("11.222.333/0001-81")).toBe(true);
    expect(isValidCnpj("11222333000182")).toBe(false);
    expect(isValidCnpj("11111111111111")).toBe(false);
    expect(isValidCnpj("123")).toBe(false);
  });

  it("valida CNPJ alfanumérico (2026)", () => {
    expect(isValidCnpj("12.ABC.345/01DE-35")).toBe(true);
    expect(isValidCnpj("12abc34501de35")).toBe(true);
    expect(isValidCnpj("12.ABC.345/01DE-36")).toBe(false);
    expect(formatCnpj("12abc34501de35")).toBe("12.ABC.345/01DE-35");
  });
});

describe("endereço da empresa", () => {
  it("gera endereço sem acentos", () => {
    expect(slugify("Padaria São João & Filhos")).toBe("padaria-sao-joao-filhos");
  });

  it("recusa endereço curto, inválido ou reservado", () => {
    expect(slugProblem("ab")).not.toBeNull();
    expect(slugProblem("Minha Empresa")).not.toBeNull();
    expect(slugProblem("painel")).not.toBeNull();
    expect(slugProblem("padaria-sao-joao")).toBeNull();
  });
});

describe("token do convite", () => {
  it("expira em 7 dias e guarda só o hash", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    expect(invitationExpiresAt(now).toISOString()).toBe("2026-12-17T12:00:00.000Z");
    const token = generateInvitationToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(hashInvitationToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashInvitationToken(token)).not.toContain(token);
  });

  it("normaliza o e-mail", () => {
    expect(normalizeEmail("  Ana@Empresa.COM ")).toBe("ana@empresa.com");
  });
});
