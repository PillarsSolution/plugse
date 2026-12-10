import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/auth/sessao";
import { ActionForm } from "@/components/action-form";
import { safeInternalPath } from "@/lib/app-url";
import { sendMagicLinkAction } from "./actions";

export const metadata: Metadata = { title: "Entrar | Plugse" };

const ERRORS: Record<string, string> = {
  link: "Este link de acesso expirou ou já foi usado. Peça um novo abaixo.",
};

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erro?: string }>;
}) {
  const { next, erro } = await searchParams;
  const target = safeInternalPath(next, "/painel");
  if (await getSession()) redirect(target);

  return (
    <main className="pl pl-auth">
      <h1>Entrar no Plugse</h1>
      <p>
        Digite seu e-mail e enviamos um link de acesso. Não precisa de senha. Se ainda não tem
        conta, ela é criada no primeiro acesso.
      </p>
      {erro && ERRORS[erro] && (
        <p role="alert" className="pl-form__error">
          {ERRORS[erro]}
        </p>
      )}
      <ActionForm action={sendMagicLinkAction} submitLabel="Receber link de acesso">
        <input type="hidden" name="next" value={target} />
        <label className="pl-field">
          <span className="pl-field__label">E-mail</span>
          <span className="pl-field__control">
            <input type="email" name="email" required autoComplete="email" autoFocus />
          </span>
        </label>
      </ActionForm>
    </main>
  );
}
