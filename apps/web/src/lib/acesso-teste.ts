import type { Ambiente } from "./ambiente";

/**
 * Senha de acesso a homologação e previews (issue #9). Com ACESSO_TESTE_SENHA definida e fora
 * da produção, o navegador pede usuário e senha (Basic Auth) antes de qualquer página.
 * Funciona em qualquer plano da Vercel e não exige conta Vercel de quem testa.
 */
export const USUARIO_TESTE = "plugse";

export function exigeSenha(ambiente: Ambiente, senha: string | undefined): boolean {
  return ambiente !== "producao" && ambiente !== "local" && Boolean(senha);
}

/** Compara em tempo constante para não vazar a senha por tempo de resposta. */
function iguais(a: string, b: string): boolean {
  let diferenca = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diferenca |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diferenca === 0;
}

export function credencialValida(cabecalho: string | null, senha: string): boolean {
  if (!cabecalho?.startsWith("Basic ")) return false;
  let decodificado: string;
  try {
    decodificado = atob(cabecalho.slice(6).trim());
  } catch {
    return false;
  }
  const separador = decodificado.indexOf(":");
  if (separador < 0) return false;
  const usuario = decodificado.slice(0, separador);
  const informada = decodificado.slice(separador + 1);
  return iguais(usuario, USUARIO_TESTE) && iguais(informada, senha);
}
