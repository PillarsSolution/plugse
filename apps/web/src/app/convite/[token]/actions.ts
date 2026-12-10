"use server";

import { getPrisma } from "@plugse/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/auth/auth";
import { requireUser } from "@/auth/sessao";
import { field, type FormState } from "@/lib/form-state";
import { TeamError } from "@/modules/core/equipe/erros";
import { acceptInvitation, findInvitationByToken } from "@/modules/core/equipe/servico";

/** Manda o link de acesso para o e-mail convidado, voltando para esta página. */
export async function requestInviteLinkAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = field(formData, "token");
  const found = await findInvitationByToken(getPrisma(), token);
  if (!found || found.status !== "valid") return { error: "Este convite não está mais válido." };
  try {
    await getAuth().api.signInMagicLink({
      body: {
        email: found.invitation.email,
        callbackURL: `/convite/${token}`,
        errorCallbackURL: `/convite/${token}?erro=link`,
      },
      headers: await headers(),
    });
  } catch {
    return { error: "Não conseguimos enviar o link agora. Tente de novo em alguns minutos." };
  }
  return { ok: "Enviamos um link de acesso para o e-mail convidado. Ele vale por 15 minutos." };
}

export async function acceptInvitationAction(_: FormState, formData: FormData): Promise<FormState> {
  const session = await requireUser();
  try {
    await acceptInvitation(getPrisma(), {
      token: field(formData, "token"),
      userId: session.user.id,
      userEmail: session.user.email,
      personName: field(formData, "personName"),
    });
  } catch (error) {
    if (error instanceof TeamError) return { error: error.message };
    throw error;
  }
  redirect("/painel");
}
