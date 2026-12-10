import { Badge, Field, PersonCell } from "@plugse/ui";
import type { Metadata } from "next";
import { getOrgContext } from "@/platform/org-context";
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
import s from "../painel.module.css";

export const metadata: Metadata = { title: "Equipe | Plugse" };

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default async function EquipePage() {
  const { actor, db } = await getOrgContext();
  const { members, invitations } = await getTeam(db);
  const invitable = ASSIGNABLE_ROLES.filter((r) => canInvite(actor.role, r));
  const manageInvites = canManageInvitations(actor.role);

  return (
    <>
      <h1>Equipe</h1>

      {invitable.length > 0 && (
        <section className={s.card} aria-labelledby="convidar">
          <h2 id="convidar">Convidar pessoa</h2>
          <p>A pessoa recebe um e-mail com o link do convite, que vale por 7 dias.</p>
          <ActionForm action={inviteAction} submitLabel="Enviar convite" layout="inline">
            <Field label="E-mail">
              <input type="email" name="email" required autoComplete="off" />
            </Field>
            <Field label="Papel">
              <select name="role" defaultValue="RECRUITER">
                {invitable.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
            </Field>
          </ActionForm>
        </section>
      )}

      <div className="pl-table-wrap">
        <table className="pl-table">
          <caption className="pl-sr-only">Pessoas na equipe</caption>
          <thead>
            <tr>
              <th scope="col">Pessoa</th>
              <th scope="col">Papel</th>
              <th scope="col">
                <span className="pl-sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const isSelf = m.userId === actor.userId;
              const who = m.user.name || m.user.email;
              const roleOptions = ASSIGNABLE_ROLES.filter((r) =>
                canChangeRole(actor.role, m.role, r),
              );
              return (
                <tr key={m.id}>
                  <td>
                    <PersonCell
                      name={who}
                      detail={isSelf ? `${m.user.email} · você` : m.user.email}
                    />
                  </td>
                  <td>
                    {roleOptions.length > 0 ? (
                      <ActionForm
                        action={changeRoleAction}
                        submitLabel="Salvar"
                        variant="secondary"
                        layout="compact"
                      >
                        <input type="hidden" name="membershipId" value={m.id} />
                        <Field>
                          <select name="role" defaultValue={m.role} aria-label={`Papel de ${who}`}>
                            {roleOptions.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABEL[r]}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </ActionForm>
                    ) : (
                      <Badge tone={m.role === "OWNER" ? "navy" : "neutral"}>
                        {ROLE_LABEL[m.role]}
                      </Badge>
                    )}
                  </td>
                  <td className="pl-num">
                    {canRemoveMember(actor.role, m.role, isSelf) && (
                      <ActionForm
                        action={removeMemberAction}
                        submitLabel="Remover"
                        variant="ghost"
                        layout="compact"
                      >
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
        <section className={s.card} aria-labelledby="pendentes">
          <h2 id="pendentes">Convites pendentes</h2>
          <div className="pl-table-wrap">
            <table className="pl-table">
              <thead>
                <tr>
                  <th scope="col">E-mail</th>
                  <th scope="col">Papel</th>
                  <th scope="col">Vale até</th>
                  <th scope="col">
                    <span className="pl-sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((i) => (
                  <tr key={i.id}>
                    <td>{i.email}</td>
                    <td>
                      <Badge>{ROLE_LABEL[i.role]}</Badge>
                    </td>
                    <td className={s.muted}>{dateFmt.format(i.expiresAt)}</td>
                    <td className="pl-num">
                      <div className={s.actions}>
                        <ActionForm
                          action={resendInvitationAction}
                          submitLabel="Reenviar"
                          variant="ghost"
                          layout="compact"
                        >
                          <input type="hidden" name="invitationId" value={i.id} />
                        </ActionForm>
                        <ActionForm
                          action={revokeInvitationAction}
                          submitLabel="Cancelar"
                          variant="ghost"
                          layout="compact"
                        >
                          <input type="hidden" name="invitationId" value={i.id} />
                        </ActionForm>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
