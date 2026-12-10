"use server";

import { getPrisma } from "@plugse/db";
import { revalidatePath } from "next/cache";
import { requireMembership } from "@/auth/sessao";
import { appUrl } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { field, type FormState } from "@/lib/form-state";
import { invitationEmail } from "@/modules/core/equipe/emails";
import { TeamError } from "@/modules/core/equipe/erros";
import { isAssignableRole } from "@/modules/core/equipe/papeis";
import {
  changeMemberRole,
  inviteMember,
  removeMember,
  revokeInvitation,
} from "@/modules/core/equipe/servico";

// A empresa e o papel vêm sempre da sessão, nunca do formulário.

async function run(fn: () => Promise<string>): Promise<FormState> {
  try {
    const ok = await fn();
    revalidatePath("/painel/equipe");
    return { ok };
  } catch (error) {
    if (error instanceof TeamError) return { error: error.message };
    throw error;
  }
}

export async function inviteAction(_: FormState, formData: FormData): Promise<FormState> {
  const { session, membership, actor } = await requireMembership();
  const role = field(formData, "role");
  if (!isAssignableRole(role)) return { error: "Escolha o papel da pessoa convidada." };
  return run(async () => {
    const { invitation, token } = await inviteMember(getPrisma(), actor, {
      email: field(formData, "email"),
      role,
    });
    try {
      await sendEmail(
        invitationEmail({
          to: invitation.email,
          url: appUrl(`/convite/${token}`),
          organizationName: membership.organization.name,
          inviterName: session.user.name,
          role,
        }),
      );
    } catch {
      return "Convite criado, mas o e-mail não saiu. Use “Reenviar” na lista de convites.";
    }
    return "Convite enviado. Ele vale por 7 dias.";
  });
}

export async function resendInvitationAction(_: FormState, formData: FormData): Promise<FormState> {
  const { session, membership, actor } = await requireMembership();
  const pending = await getPrisma().invitation.findFirst({
    where: {
      id: field(formData, "invitationId"),
      organizationId: actor.organizationId,
      acceptedAt: null,
      revokedAt: null,
    },
    select: { email: true, role: true },
  });
  if (!pending || !isAssignableRole(pending.role)) return { error: "Convite não encontrado." };
  const role = pending.role;
  return run(async () => {
    const { token } = await inviteMember(getPrisma(), actor, { email: pending.email, role });
    await sendEmail(
      invitationEmail({
        to: pending.email,
        url: appUrl(`/convite/${token}`),
        organizationName: membership.organization.name,
        inviterName: session.user.name,
        role,
      }),
    );
    return "Convite reenviado com novo prazo de 7 dias.";
  });
}

export async function revokeInvitationAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor } = await requireMembership();
  return run(async () => {
    await revokeInvitation(getPrisma(), actor, field(formData, "invitationId"));
    return "Convite cancelado.";
  });
}

export async function changeRoleAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor } = await requireMembership();
  const role = field(formData, "role");
  if (!isAssignableRole(role)) return { error: "Papel inválido." };
  return run(async () => {
    await changeMemberRole(getPrisma(), actor, field(formData, "membershipId"), role);
    return "Papel atualizado.";
  });
}

export async function removeMemberAction(_: FormState, formData: FormData): Promise<FormState> {
  const { actor } = await requireMembership();
  return run(async () => {
    await removeMember(getPrisma(), actor, field(formData, "membershipId"));
    return "Pessoa removida da equipe.";
  });
}
