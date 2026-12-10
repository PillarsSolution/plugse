import { describe, expect, it } from "vitest";
import { decidirEnvio, destinoPermitido, parseAllowlist } from "./email-politica";

const allowlist = parseAllowlist(" @plugse.com.br, Ana@Teste.com ,, ");

describe("allowlist de e-mail", () => {
  it("aceita domínios e e-mails exatos, sem diferenciar maiúsculas", () => {
    expect(allowlist).toEqual(["@plugse.com.br", "ana@teste.com"]);
    expect(destinoPermitido("fernando@plugse.com.br", allowlist)).toBe(true);
    expect(destinoPermitido("ANA@teste.com", allowlist)).toBe(true);
    expect(destinoPermitido("bia@teste.com", allowlist)).toBe(false);
    expect(destinoPermitido("x@plugse.com.br.evil.com", allowlist)).toBe(false);
    expect(destinoPermitido("x@sub.plugse.com.br", allowlist)).toBe(false);
    expect(destinoPermitido("sem-arroba", allowlist)).toBe(false);
  });
});

describe("decidirEnvio", () => {
  const base = { para: "candidato@gmail.com", assunto: "Seu acesso", allowlist };

  it("fora da produção, não escreve para quem não está na lista", () => {
    expect(decidirEnvio({ ...base, ambiente: "homologacao", temChave: true })).toEqual({
      tipo: "bloquear",
    });
    expect(decidirEnvio({ ...base, ambiente: "preview", temChave: true, allowlist: [] })).toEqual({
      tipo: "bloquear",
    });
  });

  it("fora da produção, marca o assunto com o ambiente", () => {
    expect(
      decidirEnvio({ ...base, para: "ana@teste.com", ambiente: "homologacao", temChave: true }),
    ).toEqual({ tipo: "enviar", assunto: "[Homologação] Seu acesso" });
  });

  it("sem chave: console no local, erro em produção", () => {
    expect(decidirEnvio({ ...base, ambiente: "local", temChave: false })).toEqual({
      tipo: "console",
    });
    expect(decidirEnvio({ ...base, ambiente: "producao", temChave: false }).tipo).toBe("erro");
  });

  it("em produção envia para qualquer destinatário, sem prefixo", () => {
    expect(decidirEnvio({ ...base, ambiente: "producao", temChave: true })).toEqual({
      tipo: "enviar",
      assunto: "Seu acesso",
    });
  });
});
