import { getPrisma } from "@plugse/db";
import type { Metadata } from "next";
import Link from "next/link";
import { signOutAction } from "@/app/entrar/actions";
import { getSession } from "@/auth/sessao";
import { ActionForm } from "@/components/action-form";
import { AuthAlert, AuthShell } from "@/components/auth-shell";
import { normalizeEmail } from "@/modules/core/equipe/convite-token";
import { ROLE_LABEL } from "@/modules/core/equipe/papeis";
import { findInvitationByToken } from "@/modules/core/equipe/servico";
import { acceptInvitationAction, requestInviteLinkAction } from "./actions";

export const metadata: Metadata = { title: "Convite | Plugse", robots: { index: false } };

const STATUS_MESSAGE = {
  expired: "Este convite expirou. Peça um novo convite a quem convidou você.",
  used: "Este convite já foi usado.",
  revoked: "Este convite foi cancelado. Peça um novo convite a quem convidou você.",
} as const;

export default async function ConvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { token } = await params;
  const { erro } = await searchParams;
  const found = await findInvitationByToken(getPrisma(), token);

  if (!found) {
    return (
      <AuthShell title="Convite não encontrado">
        <p>Confira o link do e-mail ou peça um novo convite a quem convidou você.</p>
      </AuthShell>
    );
  }

  const { invitation, status } = found;
  const org = invitation.organization.name;
  if (status !== "valid") {
    return (
      <AuthShell title={`Convite para ${org}`}>
        <p>{STATUS_MESSAGE[status]}</p>
        {status === "used" && <Link href="/painel">Ir para o painel</Link>}
      </AuthShell>
    );
  }

  const session = await getSession();
  const intro = (
    <p>
      {invitation.invitedBy?.name || "Alguém da equipe"} convidou você para a equipe da{" "}
      <strong>{org}</strong> como <strong>{ROLE_LABEL[invitation.role]}</strong>.
    </p>
  );

  if (!session) {
    return (
      <AuthShell title={`Convite para ${org}`}>
        {intro}
        {erro === "link" && (
          <AuthAlert>O link de acesso expirou ou já foi usado. Peça um novo.</AuthAlert>
        )}
        <p>Para aceitar, enviaremos um link de acesso para {invitation.email}.</p>
        <ActionForm action={requestInviteLinkAction} submitLabel="Receber link de acesso">
          <input type="hidden" name="token" value={token} />
        </ActionForm>
      </AuthShell>
    );
  }

  if (normalizeEmail(session.user.email) !== invitation.email) {
    return (
      <AuthShell title={`Convite para ${org}`}>
        <p>Este convite foi enviado para outro e-mail. Saia e entre com o e-mail convidado.</p>
        <form action={signOutAction}>
          <button type="submit" className="pl-btn pl-btn--secondary">
            Sair
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={`Convite para ${org}`}>
      {intro}
      <ActionForm action={acceptInvitationAction} submitLabel="Entrar na equipe">
        <input type="hidden" name="token" value={token} />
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
      </ActionForm>
    </AuthShell>
  );
}
