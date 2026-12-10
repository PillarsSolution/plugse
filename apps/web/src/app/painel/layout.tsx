import { Button } from "@plugse/ui";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/entrar/actions";
import { ROLE_LABEL } from "@/modules/core/equipe/papeis";
import { getOrgContext } from "@/platform/org-context";
import { PainelNav } from "./nav";
import s from "./painel.module.css";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const { user, organization, role } = await getOrgContext();
  return (
    <div className={s.app}>
      <PainelNav
        userName={user.name || user.email}
        detail={`${organization.name} · ${ROLE_LABEL[role]}`}
      />
      <div className={s.body}>
        <header className={s.top}>
          <strong>{organization.name}</strong>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Sair
            </Button>
          </form>
        </header>
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}
