"use server";

import { getPrisma } from "@plugse/db";
import { redirect } from "next/navigation";
import { requireUser } from "@/auth/sessao";
import { field, type FormState } from "@/lib/form-state";
import { TeamError } from "@/modules/core/equipe/erros";
import { createOrganizationForUser } from "@/modules/core/equipe/servico";

export async function createOrganizationAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireUser();
  try {
    await createOrganizationForUser(getPrisma(), {
      userId: session.user.id,
      personName: field(formData, "personName"),
      organizationName: field(formData, "organizationName"),
      slug: field(formData, "slug"),
      cnpj: field(formData, "cnpj"),
    });
  } catch (error) {
    if (error instanceof TeamError) return { error: error.message };
    throw error;
  }
  redirect("/painel");
}
