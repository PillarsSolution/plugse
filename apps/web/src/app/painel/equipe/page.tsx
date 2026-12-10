import { getPrisma } from "@plugse/db";
import type { Metadata } from "next";
import { requireMembership } from "@/auth/sessao";
import { ActionForm } from "@/components/action-form";
import {
  ASSIGNABLE_ROLES,
  canChangeRole,
  canInvite,
  canManageInvitations,
  canRemoveMember,
  ROLE_LABEL,
} from "@/modules/core/equipe/papeis";
import { getTeam } from "@/modules/core/equipe/servico";
import {
  changeRoleAction,
  inviteAction,
  removeMemberAction,
  resendInvitationAction,
  revokeInvitationAction,
} from "./actions";

export const metadata: Metadata = { title: "Equipe | Plugse" };

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default async function EquipePage() {
  const { actor } = await requireMembership();
  const { members, invitations } = await getTeam(getPrisma(), actor.organizationId);
  const invitable = ASSIGNABLE_ROLES.filter((r) => canInvite(actor.role, r));
  const manageInvites = canManageInvitations(actor.role);

  return (
    <section>
      <h1>Equipe</h1>

      {invitable.length > 0 && (
        <ActionForm action={inviteAction} submitLabel="Enviar convite" className="pl-inline-form">
          <label className="pl-field">
            <span className="pl-field__label">E-mail</span>
            <span className="pl-field__control">
              <input type="email" name="email" required />
            </span>
          </label>
          <label className="pl-field">
            <span className="pl-field__label">Papel</span>
            <span className="pl-field__control">
              <select name="role" defaultValue="RECRUITER">
                {invitable.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </ActionForm>
      )}

      <div className="pl-table-wrap">
        <table className="pl-table">
          <caption>Pessoas na equipe</caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">E-mail</th>
              <th scope="col">Papel</th>
              <th scope="col">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const isSelf = m.userId === actor.userId;
              const roleOptions = ASSIGNABLE_ROLES.filter((r) =>
                canChangeRole(actor.role, m.role, r),
              );
              return (
                <tr key={m.id}>
                  <td>
                    {m.user.name || "—"}
                    {isSelf && " (você)"}
                  </td>
                  <td>{m.user.email}</td>
                  <td>
                    {roleOptions.length > 0 ? (
                      <ActionForm
                        action={changeRoleAction}
                        submitLabel="Salvar"
                        variant="secondary"
                        className="pl-inline-form"
                      >
                        <input type="hidden" name="membershipId" value={m.id} />
                        <select
                          name="role"
                          defaultValue={m.role}
                          aria-label={`Papel de ${m.user.name || m.user.email}`}
                        >
                          {roleOptions.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </option>
                          ))}
                        </select>
                      </ActionForm>
                    ) : (
                      ROLE_LABEL[m.role]
                    )}
                  </td>
                  <td>
                    {canRemoveMember(actor.role, m.role, isSelf) && (
                      <ActionForm action={removeMemberAction} submitLabel="Remover" variant="ghost">
                        <input type="hidden" name="membershipId" value={m.id} />
                      </ActionForm>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {manageInvites && invitations.length > 0 && (
        <div className="pl-table-wrap">
          <table className="pl-table">
            <caption>Convites pendentes</caption>
            <thead>
              <tr>
                <th scope="col">E-mail</th>
                <th scope="col">Papel</th>
                <th scope="col">Vale até</th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {invitations.map((i) => (
                <tr key={i.id}>
                  <td>{i.email}</td>
                  <td>{ROLE_LABEL[i.role]}</td>
                  <td>{dateFmt.format(i.expiresAt)}</td>
                  <td>
                    <ActionForm
                      action={resendInvitationAction}
                      submitLabel="Reenviar"
                      variant="ghost"
                    >
                      <input type="hidden" name="invitationId" value={i.id} />
                    </ActionForm>
                    <ActionForm
                      action={revokeInvitationAction}
                      submitLabel="Cancelar"
                      variant="ghost"
                    >
                      <input type="hidden" name="invitationId" value={i.id} />
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
