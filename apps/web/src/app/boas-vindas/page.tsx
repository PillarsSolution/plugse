import { getPrisma } from "@plugse/db";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/auth/sessao";
import { ActionForm } from "@/components/action-form";
import { AuthShell } from "@/components/auth-shell";
import { listMemberships } from "@/modules/core/equipe/servico";
import { createOrganizationAction } from "./actions";
import { OrganizationFields } from "./slug-field";

export const metadata: Metadata = { title: "Boas-vindas | Plugse" };

export default async function BoasVindasPage() {
  const session = await requireUser();
  if ((await listMemberships(getPrisma(), session.user.id)).length > 0) redirect("/painel");

  return (
    <AuthShell title="Boas-vindas ao Plugse">
      <p>
        Conte quem é você e qual é a sua empresa. Você será o proprietário da conta e poderá
        convidar sua equipe.
      </p>
      <ActionForm action={createOrganizationAction} submitLabel="Criar empresa">
        <label className="pl-field">
          <span className="pl-field__label">Seu nome</span>
          <span className="pl-field__control">
            <input
              name="personName"
              required
              minLength={2}
              defaultValue={session.user.name}
              autoComplete="name"
            />
          </span>
        </label>
        <OrganizationFields />
        <label className="pl-field">
          <span className="pl-field__label">CNPJ (opcional)</span>
          <span className="pl-field__control">
            <input name="cnpj" inputMode="text" maxLength={18} />
          </span>
          <span className="pl-field__hint">
            Aceita o formato com letras, em vigor desde julho de 2026.
          </span>
        </label>
      </ActionForm>
    </AuthShell>
  );
}
