import { describe, expect, it } from "vitest";
import { credencialValida, exigeSenha } from "./acesso-teste";

const basic = (texto: string) => `Basic ${btoa(texto)}`;

describe("acesso de teste", () => {
  it("só exige senha em preview e homologação, e só se houver senha", () => {
    expect(exigeSenha("homologacao", "s3nha")).toBe(true);
    expect(exigeSenha("preview", "s3nha")).toBe(true);
    expect(exigeSenha("homologacao", undefined)).toBe(false);
    expect(exigeSenha("producao", "s3nha")).toBe(false);
    expect(exigeSenha("local", "s3nha")).toBe(false);
  });

  it("confere usuário e senha", () => {
    expect(credencialValida(basic("plugse:s3nha"), "s3nha")).toBe(true);
    expect(credencialValida(basic("plugse:errada"), "s3nha")).toBe(false);
    expect(credencialValida(basic("outro:s3nha"), "s3nha")).toBe(false);
    expect(credencialValida(basic("plugse:s3nha:extra"), "s3nha")).toBe(false);
    expect(credencialValida("Basic %%%", "s3nha")).toBe(false);
    expect(credencialValida(null, "s3nha")).toBe(false);
  });
});
