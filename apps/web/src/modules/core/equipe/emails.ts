// Textos dos e-mails de acesso e de convite.
import type { EmailMessage } from "@/lib/email";
import { ROLE_LABEL, type Role } from "./papeis";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(title: string, body: string, cta: { label: string; url: string }, footer: string) {
  const url = escapeHtml(cta.url);
  return `<!doctype html><html lang="pt-BR"><body style="font-family:Arial,sans-serif;line-height:1.5">
<h1 style="font-size:20px">${title}</h1>
${body}
<p><a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${escapeHtml(cta.label)}</a></p>
<p style="font-size:13px">Se o botão não funcionar, copie e cole este endereço no navegador:<br>${url}</p>
<p style="font-size:13px">${footer}</p>
</body></html>`;
}

export function magicLinkEmail(to: string, url: string): EmailMessage {
  return {
    to,
    subject: "Seu link de acesso ao Plugse",
    text: `Use o link abaixo para entrar no Plugse. Ele vale por 15 minutos e só pode ser usado uma vez.\n\n${url}\n\nSe você não pediu este acesso, ignore este e-mail.`,
    html: layout(
      "Seu link de acesso ao Plugse",
      "<p>Clique no botão para entrar. O link vale por 15 minutos e só pode ser usado uma vez.</p>",
      { label: "Entrar no Plugse", url },
      "Se você não pediu este acesso, ignore este e-mail.",
    ),
  };
}

export interface InvitationEmailInput {
  to: string;
  url: string;
  organizationName: string;
  inviterName: string;
  role: Role;
}

export function invitationEmail(input: InvitationEmailInput): EmailMessage {
  const org = escapeHtml(input.organizationName);
  const inviter = escapeHtml(input.inviterName || "Alguém da equipe");
  const role = ROLE_LABEL[input.role];
  return {
    to: input.to,
    subject: `Convite para a equipe da ${input.organizationName} no Plugse`,
    text: `${input.inviterName || "Alguém da equipe"} convidou você para entrar na equipe da ${input.organizationName} no Plugse como ${role}.\n\nAceite o convite em até 7 dias:\n${input.url}`,
    html: layout(
      `Convite para a equipe da ${org}`,
      `<p>${inviter} convidou você para entrar na equipe da <strong>${org}</strong> no Plugse como <strong>${role}</strong>.</p>`,
      { label: "Aceitar convite", url: input.url },
      "O convite vale por 7 dias. Se você não esperava este convite, ignore este e-mail.",
    ),
  };
}
