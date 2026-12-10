import { type Ambiente, ROTULO_AMBIENTE } from "./ambiente";

/**
 * Fora da produção, e-mail só sai para endereços da lista EMAIL_ALLOWLIST: e-mails
 * completos ("ana@empresa.com") ou domínios inteiros ("@plugse.com.br"), separados por
 * vírgula. Lista vazia fora da produção = nenhum e-mail sai. Assim homologação e previews
 * nunca escrevem para candidatos reais (issue #9).
 */
export function parseAllowlist(valor: string | undefined): string[] {
  return (valor ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function destinoPermitido(email: string, allowlist: readonly string[]): boolean {
  const destino = email.trim().toLowerCase();
  const arroba = destino.lastIndexOf("@");
  if (arroba < 1) return false;
  const dominio = destino.slice(arroba);
  return allowlist.some((item) => (item.startsWith("@") ? item === dominio : item === destino));
}

export type DecisaoEnvio =
  | { tipo: "enviar"; assunto: string }
  | { tipo: "console" }
  | { tipo: "bloquear" }
  | { tipo: "erro"; mensagem: string };

/** Decide o que fazer com um e-mail, sem efeitos colaterais (testável). */
export function decidirEnvio(params: {
  ambiente: Ambiente;
  temChave: boolean;
  para: string;
  assunto: string;
  allowlist: readonly string[];
}): DecisaoEnvio {
  const { ambiente, temChave, para, assunto, allowlist } = params;
  if (ambiente === "producao") {
    return temChave
      ? { tipo: "enviar", assunto }
      : { tipo: "erro", mensagem: "RESEND_API_KEY não definida. Veja docs/ambientes.md." };
  }
  if (!temChave) return { tipo: "console" };
  if (!destinoPermitido(para, allowlist)) return { tipo: "bloquear" };
  return { tipo: "enviar", assunto: `[${ROTULO_AMBIENTE[ambiente]}] ${assunto}` };
}
