"use server";
import { configListaEspera, registrarInscricao, validarInscricao } from "@/lib/lista-espera";
import { provedorResend } from "@/lib/resend";

export type EstadoListaEspera =
  | { status: "inicial" }
  | { status: "erro"; erros: Record<string, string>; mensagem: string }
  | { status: "ok" };

export async function entrarNaListaDeEspera(
  _anterior: EstadoListaEspera,
  form: FormData,
): Promise<EstadoListaEspera> {
  // Campo invisível: pessoas não preenchem, robôs simples sim. Finge sucesso sem gravar.
  if (typeof form.get("site") === "string" && form.get("site") !== "") return { status: "ok" };

  const validacao = validarInscricao(form);
  if (!validacao.ok) {
    return {
      status: "erro",
      erros: validacao.erros as Record<string, string>,
      mensagem: "Confira os campos destacados.",
    };
  }

  const config = configListaEspera();
  try {
    await registrarInscricao(
      validacao.dados,
      config,
      config ? provedorResend(process.env.RESEND_API_KEY!) : null,
    );
  } catch (erro) {
    console.error("lista-espera: falha ao registrar", (erro as Error)?.name);
    return {
      status: "erro",
      erros: {},
      mensagem: "Não conseguimos registrar agora. Tente de novo em alguns minutos.",
    };
  }
  return { status: "ok" };
}
