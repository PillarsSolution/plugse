"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/auth/auth";
import { safeInternalPath } from "@/lib/app-url";
import { field, type FormState } from "@/lib/form-state";
import { isValidEmail, normalizeEmail } from "@/modules/core/equipe/convite-token";

/** Envia o link mágico. Serve para cadastro e login: quem não tem conta ganha uma. */
export async function sendMagicLinkAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = normalizeEmail(field(formData, "email"));
  if (!isValidEmail(email)) return { error: "Informe um e-mail válido." };
  const next = safeInternalPath(field(formData, "next"), "/painel");
  try {
    await getAuth().api.signInMagicLink({
      body: { email, callbackURL: next, errorCallbackURL: "/entrar?erro=link" },
      headers: await headers(),
    });
  } catch {
    return { error: "Não conseguimos enviar o link agora. Tente de novo em alguns minutos." };
  }
  return { ok: "Enviamos um link de acesso para o seu e-mail. Ele vale por 15 minutos." };
}

export async function signOutAction(): Promise<void> {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/entrar");
}
